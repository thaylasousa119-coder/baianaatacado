"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "./db";
import { audit } from "./audit";
import { clientIp, destroySession, hashPassword, loginCustomer, passwordProblems, revokeAllSessions } from "./auth";
import { isValidBRPhone, isValidDocument, UFS } from "./br";
import { randomToken, sha256 } from "./crypto";
import { emailConfigured, sendEmail } from "./mailer";
import { notifyAdmins } from "./notify";
import { rateLimit } from "./ratelimit";
import { getSettings } from "./settings";
import { onlyDigits } from "./text";

export type FormState = { error?: string; fieldErrors?: Record<string, string>; ok?: string; values?: Record<string, string> };

const signupSchema = z.object({
  responsibleName: z.string().trim().min(3, "Informe o nome completo.").max(120),
  storeName: z.string().trim().min(2, "Informe o nome da loja.").max(120),
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(160),
  whatsapp: z.string().refine(isValidBRPhone, "WhatsApp inválido. Use DDD + número."),
  document: z.string().optional(),
  cep: z.string().refine((v) => onlyDigits(v).length === 8, "CEP inválido."),
  street: z.string().trim().min(2, "Informe o endereço.").max(160),
  number: z.string().trim().min(1, "Informe o número.").max(20),
  complement: z.string().trim().max(80).optional(),
  district: z.string().trim().min(2, "Informe o bairro.").max(80),
  city: z.string().trim().min(2, "Informe a cidade.").max(80),
  state: z.string().refine((v) => UFS.includes(v), "Selecione o estado."),
  password: z.string(),
  password2: z.string(),
  terms: z.literal("on", { message: "É preciso aceitar os termos e a política de privacidade." }),
  marketing: z.string().optional(),
});

export async function signupAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const raw = Object.fromEntries([...fd.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const values = { ...raw, password: "", password2: "" };
  const ip = await clientIp();
  if (!rateLimit(`signup:${ip}`, 5, 60 * 60 * 1000)) return { error: "Muitas tentativas de cadastro. Tente mais tarde.", values };

  const parsed = signupSchema.safeParse(raw);
  const fieldErrors: Record<string, string> = {};
  if (!parsed.success) for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
  const settings = await getSettings();
  const doc = onlyDigits(raw.document);
  if (settings.requireDocument && !doc) fieldErrors.document = "Informe o CPF ou CNPJ.";
  if (doc && !isValidDocument(doc)) fieldErrors.document = "CPF ou CNPJ inválido.";
  const pwErr = passwordProblems(raw.password ?? "");
  if (pwErr) fieldErrors.password = pwErr;
  if (raw.password !== raw.password2) fieldErrors.password2 = "As senhas não conferem.";
  if (Object.keys(fieldErrors).length || !parsed.success) return { error: "Confira os campos destacados.", fieldErrors, values };

  const d = parsed.data;
  const dup = await db.customer.findFirst({ where: { OR: [{ email: d.email }, ...(doc ? [{ document: doc }] : [])] }, select: { email: true } });
  if (dup) {
    return dup.email === d.email
      ? { error: "Este e-mail já tem cadastro. Entre ou recupere a senha.", fieldErrors: { email: "E-mail já cadastrado." }, values }
      : { error: "Este CPF/CNPJ já tem cadastro. Fale com o atendimento se precisar de ajuda.", fieldErrors: { document: "Documento já cadastrado." }, values };
  }

  const canVerify = emailConfigured();
  const customer = await db.customer.create({
    data: {
      responsibleName: d.responsibleName,
      storeName: d.storeName,
      email: d.email,
      whatsapp: onlyDigits(d.whatsapp),
      document: doc || null,
      cep: onlyDigits(d.cep),
      street: d.street,
      number: d.number,
      complement: d.complement || null,
      district: d.district,
      city: d.city,
      state: d.state,
      passwordHash: await hashPassword(raw.password),
      // Sem e-mail configurado não dá para verificar: o cadastro vai direto para aprovação manual,
      // e o painel mostra que o e-mail não foi verificado.
      status: canVerify ? "PENDING_VERIFICATION" : "PENDING_APPROVAL",
      acceptedTermsAt: new Date(),
      marketingConsent: d.marketing === "on",
      statusEvents: { create: { toStatus: canVerify ? "PENDING_VERIFICATION" : "PENDING_APPROVAL", reason: "Cadastro pelo site" } },
    },
  });
  await audit({ type: "customer", id: customer.id, name: customer.storeName }, "customer.signup", { entity: "Customer", entityId: customer.id, ip });

  if (canVerify) await sendVerification(customer.id, customer.email);
  await notifyAdmins(
    "customer.signup",
    "Novo cadastro de lojista",
    `${customer.storeName} (${customer.responsibleName}) — ${customer.city}/${customer.state}`,
    `/painel/lojistas/${customer.id}`,
  );

  await loginCustomer(d.email, raw.password);
  redirect("/conta/status?novo=1");
}

async function sendVerification(customerId: string, email: string) {
  const token = randomToken();
  await db.authToken.create({ data: { purpose: "VERIFY_EMAIL", tokenHash: sha256(token), customerId, expiresAt: new Date(Date.now() + 48 * 3600 * 1000) } });
  await sendEmail(email, "Confirme seu e-mail — Baiana Celular Atacado", `Olá! Confirme seu e-mail para seguir com o cadastro no atacado da Baiana Celular:\n\n${process.env.APP_URL}/verificar-email?t=${token}\n\nO link vale por 48 horas.`);
}

export async function verifyEmailToken(token: string): Promise<boolean> {
  const t = await db.authToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!t || t.purpose !== "VERIFY_EMAIL" || t.usedAt || t.expiresAt < new Date() || !t.customerId) return false;
  await db.$transaction(async (tx) => {
    await tx.authToken.update({ where: { id: t.id }, data: { usedAt: new Date() } });
    const c = await tx.customer.findUniqueOrThrow({ where: { id: t.customerId! } });
    await tx.customer.update({
      where: { id: c.id },
      data: { emailVerifiedAt: new Date(), ...(c.status === "PENDING_VERIFICATION" ? { status: "PENDING_APPROVAL" } : {}) },
    });
    if (c.status === "PENDING_VERIFICATION") {
      await tx.customerStatusEvent.create({ data: { customerId: c.id, fromStatus: c.status, toStatus: "PENDING_APPROVAL", reason: "E-mail verificado" } });
    }
  });
  await notifyAdmins("customer.pending", "Lojista aguardando aprovação", "Um cadastro confirmou o e-mail e aguarda aprovação.", `/painel/lojistas/${t.customerId}`);
  return true;
}

export async function resendVerificationAction() {
  const { currentCustomer } = await import("./auth");
  const c = await currentCustomer();
  if (!c || c.emailVerifiedAt) redirect("/conta/status");
  if (!rateLimit(`verify:${c.id}`, 3, 60 * 60 * 1000)) redirect("/conta/status?erro=Aguarde+antes+de+pedir+outro+e-mail.");
  await sendVerification(c.id, c.email);
  redirect("/conta/status?ok=Enviamos+um+novo+link+para+o+seu+e-mail.");
}

export async function loginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "");
  const ip = await clientIp();
  if (!rateLimit(`login:${ip}`, 20, 15 * 60 * 1000)) return { error: "Muitas tentativas. Aguarde alguns minutos.", values: { email } };
  const r = await loginCustomer(email, String(fd.get("password") ?? ""));
  if (!r.ok) return { error: r.error, values: { email } };
  const c = await db.customer.findUniqueOrThrow({ where: { id: r.userId } });
  await audit({ type: "customer", id: c.id, name: c.storeName }, "customer.login", { entity: "Customer", entityId: c.id, ip });
  const next = String(fd.get("next") ?? "");
  redirect(c.status === "APPROVED" ? (next.startsWith("/") && !next.startsWith("//") ? next : "/catalogo") : "/conta/status");
}

export async function logoutAction() {
  await destroySession("customer");
  redirect("/");
}

export async function requestResetAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const ip = await clientIp();
  if (!rateLimit(`reset:${ip}`, 5, 60 * 60 * 1000)) return { error: "Muitas solicitações. Tente mais tarde." };
  if (!emailConfigured()) {
    return { error: "A recuperação por e-mail ainda não está ativa. Fale com o atendimento pelo WhatsApp para redefinir sua senha." };
  }
  const c = await db.customer.findUnique({ where: { email } });
  if (c) {
    const token = randomToken();
    await db.authToken.create({ data: { purpose: "RESET_PASSWORD", tokenHash: sha256(token), customerId: c.id, expiresAt: new Date(Date.now() + 3600 * 1000) } });
    await sendEmail(email, "Redefinir senha — Baiana Celular Atacado", `Recebemos um pedido para redefinir sua senha.\n\n${process.env.APP_URL}/redefinir-senha?t=${token}\n\nO link vale por 1 hora. Se não foi você, ignore este e-mail.`);
    await notifyAdmins("customer.reset", "Pedido de recuperação de senha", `${c.storeName} pediu para redefinir a senha.`);
  }
  // Mesma resposta exista ou não o e-mail.
  return { ok: "Se o e-mail estiver cadastrado, você vai receber um link em instantes." };
}

export async function resetPasswordAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("t") ?? "");
  const pw = String(fd.get("password") ?? "");
  if (pw !== String(fd.get("password2") ?? "")) return { error: "As senhas não conferem." };
  const p = passwordProblems(pw);
  if (p) return { error: p };
  const t = await db.authToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!t || t.purpose !== "RESET_PASSWORD" || t.usedAt || t.expiresAt < new Date() || !t.customerId) return { error: "Link inválido ou expirado. Peça outro." };
  await db.$transaction([
    db.authToken.update({ where: { id: t.id }, data: { usedAt: new Date() } }),
    db.customer.update({ where: { id: t.customerId }, data: { passwordHash: await hashPassword(pw), failedLogins: 0, lockedUntil: null } }),
  ]);
  await revokeAllSessions({ customerId: t.customerId });
  await audit({ type: "customer", id: t.customerId }, "customer.password_reset", { entity: "Customer", entityId: t.customerId, ip: await clientIp() });
  redirect("/entrar?ok=Senha+alterada.+Entre+com+a+nova+senha.");
}
