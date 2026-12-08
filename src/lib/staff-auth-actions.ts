"use server";
import { redirect } from "next/navigation";
import { audit } from "./audit";
import { clientIp, completeStaff2fa, currentStaff, destroySession, loginStaff } from "./auth";
import { verifyTotp } from "./crypto";
import { db } from "./db";
import { notifyAdmins } from "./notify";
import { rateLimit } from "./ratelimit";
import type { FormState } from "./customer-auth-actions";

export async function staffLoginAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "");
  const ip = await clientIp();
  if (!rateLimit(`staff-login:${ip}`, 10, 15 * 60 * 1000)) return { error: "Muitas tentativas. Aguarde alguns minutos.", values: { email } };
  const r = await loginStaff(email, String(fd.get("password") ?? ""));
  if (!r.ok) {
    await audit({ type: "system" }, "staff.login_failed", { reason: email.slice(0, 120), ip });
    if (r.error.includes("bloqueado")) await notifyAdmins("security.lockout", "Tentativas suspeitas no painel", `Acesso de ${email.slice(0, 80)} bloqueado temporariamente. IP ${ip}.`);
    return { error: r.error, values: { email } };
  }
  if (r.needs2fa) redirect("/painel/entrar?etapa=2fa");
  const u = await db.staffUser.findUniqueOrThrow({ where: { id: r.userId } });
  await audit({ type: "staff", id: u.id, name: u.name }, "staff.login", { ip });
  redirect("/painel");
}

export async function staff2faAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const u = await currentStaff({ allowPending2fa: true });
  if (!u) redirect("/painel/entrar");
  const ip = await clientIp();
  if (!rateLimit(`staff-2fa:${u.id}`, 6, 10 * 60 * 1000)) {
    await destroySession("staff");
    return { error: "Muitas tentativas de código. Entre novamente." };
  }
  if (!u.totpSecret || !verifyTotp(u.totpSecret, String(fd.get("code") ?? ""))) {
    await audit({ type: "staff", id: u.id, name: u.name }, "staff.2fa_failed", { ip });
    return { error: "Código inválido." };
  }
  await completeStaff2fa();
  await audit({ type: "staff", id: u.id, name: u.name }, "staff.login", { ip, reason: "com 2FA" });
  redirect("/painel");
}

export async function staffLogoutAction() {
  const u = await currentStaff({ allowPending2fa: true });
  if (u) await audit({ type: "staff", id: u.id, name: u.name }, "staff.logout", { ip: await clientIp() });
  await destroySession("staff");
  redirect("/painel/entrar");
}
