"use server";
import { redirect } from "next/navigation";
import type { CustomerStatus } from "@prisma/client";
import { audit } from "./audit";
import { clientIp, hashPassword, passwordProblems, requireStaff, revokeAllSessions } from "./auth";
import { isValidBRPhone, isValidDocument, UFS } from "./br";
import { db } from "./db";
import { CUSTOMER_STATUS_LABEL } from "./labels";
import { sendEmail } from "./mailer";
import { getSettings } from "./settings";
import { onlyDigits } from "./text";
import type { Permission } from "./permissions";

const go = (id: string, k: "ok" | "erro", m: string) => redirect(`/painel/lojistas/${id}?${k}=${encodeURIComponent(m)}`);

const TRANSITIONS: Record<string, { to: CustomerStatus; perm: Permission; needsReason: boolean }> = {
  approve: { to: "APPROVED", perm: "customers.approve", needsReason: false },
  reject: { to: "REJECTED", perm: "customers.approve", needsReason: true },
  block: { to: "BLOCKED", perm: "customers.block", needsReason: true },
  unblock: { to: "APPROVED", perm: "customers.block", needsReason: false },
  inactivate: { to: "INACTIVE", perm: "customers.block", needsReason: true },
};

export async function customerDecisionAction(fd: FormData) {
  const id = String(fd.get("id"));
  const op = String(fd.get("op"));
  const t = TRANSITIONS[op];
  if (!t) go(id, "erro", "Ação inválida.");
  const me = await requireStaff(t.perm);
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 500);
  if (t.needsReason && reason.length < 5) go(id, "erro", "Informe a justificativa (mínimo 5 caracteres).");
  const c = await db.customer.findUnique({ where: { id } });
  if (!c) redirect("/painel/lojistas");
  if (c.status === t.to) go(id, "ok", "Nada a mudar.");

  await db.$transaction([
    db.customer.update({ where: { id }, data: { status: t.to, statusReason: reason || null, ...(op === "approve" && !c.sellerId && me.role === "SELLER" ? { sellerId: me.id } : {}) } }),
    db.customerStatusEvent.create({ data: { customerId: id, fromStatus: c.status, toStatus: t.to, reason: reason || null, staffId: me.id } }),
  ]);
  if (t.to === "BLOCKED" || t.to === "INACTIVE") await revokeAllSessions({ customerId: id });
  await audit({ type: "staff", id: me.id, name: me.name }, `customer.${op}`, { entity: "Customer", entityId: id, before: { status: c.status }, after: { status: t.to }, reason, ip: await clientIp() });

  let note = "";
  if (op === "approve") {
    const s = await getSettings();
    const r = await sendEmail(c.email, "Seu acesso ao atacado da Baiana Celular foi aprovado", `Olá, ${c.responsibleName.split(" ")[0]}!\n\nO cadastro de ${c.storeName} foi aprovado. Você já pode ver preços de atacado, estoque e fazer pedidos:\n\n${process.env.APP_URL ?? ""}/entrar\n\nQualquer dúvida, chame no WhatsApp ${s.whatsappAcessorios}.\n\nBaiana Celular Atacado`);
    note = r.sent ? " E-mail de aprovação enviado." : " E-mail não está configurado: avise o lojista pelo WhatsApp (botão abaixo).";
  }
  go(id, "ok", `Status alterado para "${CUSTOMER_STATUS_LABEL[t.to]}".${note}`);
}

export async function customerAdminUpdateAction(fd: FormData) {
  const id = String(fd.get("id"));
  const me = await requireStaff("customers.view");
  const c = await db.customer.findUnique({ where: { id } });
  if (!c) redirect("/painel/lojistas");
  const data: Record<string, unknown> = { internalNotes: String(fd.get("internalNotes") ?? "").slice(0, 4000) || null };
  if (me.perms.has("customers.edit")) {
    const sellerId = String(fd.get("sellerId") ?? "");
    data.sellerId = sellerId || null;
  }
  await db.customer.update({ where: { id }, data });
  await audit({ type: "staff", id: me.id, name: me.name }, "customer.admin_update", { entity: "Customer", entityId: id, before: { internalNotes: c.internalNotes, sellerId: c.sellerId }, after: data, ip: await clientIp() });
  go(id, "ok", "Ficha atualizada.");
}

export async function customerVerifyEmailManuallyAction(fd: FormData) {
  const id = String(fd.get("id"));
  const me = await requireStaff("customers.approve");
  const c = await db.customer.findUniqueOrThrow({ where: { id } });
  await db.customer.update({ where: { id }, data: { emailVerifiedAt: new Date(), ...(c.status === "PENDING_VERIFICATION" ? { status: "PENDING_APPROVAL" } : {}) } });
  if (c.status === "PENDING_VERIFICATION") await db.customerStatusEvent.create({ data: { customerId: id, fromStatus: c.status, toStatus: "PENDING_APPROVAL", reason: "E-mail confirmado manualmente pela equipe", staffId: me.id } });
  await audit({ type: "staff", id: me.id, name: me.name }, "customer.email_verified_manually", { entity: "Customer", entityId: id, ip: await clientIp() });
  go(id, "ok", "E-mail marcado como verificado.");
}

/** Vendedor ou CEO cadastra um lojista pelo painel (ex.: atendimento no balcão). Entra como aguardando aprovação. */
export async function staffCreateCustomerAction(fd: FormData) {
  const me = await requireStaff("customers.create");
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const back = (m: string) => redirect(`/painel/lojistas/novo?erro=${encodeURIComponent(m)}`);
  const email = g("email").toLowerCase();
  const doc = onlyDigits(g("document"));
  const s = await getSettings();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) back("E-mail inválido.");
  if (!isValidBRPhone(g("whatsapp"))) back("WhatsApp inválido.");
  if (s.requireDocument && !doc) back("Informe o CPF ou CNPJ.");
  if (doc && !isValidDocument(doc)) back("CPF ou CNPJ inválido.");
  if (!UFS.includes(g("state"))) back("Estado inválido.");
  for (const k of ["responsibleName", "storeName", "street", "number", "district", "city"]) if (!g(k)) back("Preencha todos os campos obrigatórios.");
  const pw = g("password");
  const pwErr = passwordProblems(pw);
  if (pwErr) back(pwErr);
  if (await db.customer.findFirst({ where: { OR: [{ email }, ...(doc ? [{ document: doc }] : [])] } })) back("Já existe cadastro com este e-mail ou documento.");
  const c = await db.customer.create({
    data: {
      responsibleName: g("responsibleName"), storeName: g("storeName"), email, whatsapp: onlyDigits(g("whatsapp")), document: doc || null,
      cep: onlyDigits(g("cep")), street: g("street"), number: g("number"), complement: g("complement") || null, district: g("district"), city: g("city"), state: g("state"),
      passwordHash: await hashPassword(pw), status: "PENDING_APPROVAL", acceptedTermsAt: new Date(), sellerId: me.role === "SELLER" ? me.id : null,
      statusEvents: { create: { toStatus: "PENDING_APPROVAL", reason: `Cadastrado pela equipe (${me.name})`, staffId: me.id } },
    },
  });
  await audit({ type: "staff", id: me.id, name: me.name }, "customer.create_by_staff", { entity: "Customer", entityId: c.id, after: { storeName: c.storeName, email }, ip: await clientIp() });
  redirect(`/painel/lojistas/${c.id}?ok=${encodeURIComponent("Lojista cadastrado. Passe a senha provisória ao cliente e peça para trocá-la no primeiro acesso.")}`);
}
