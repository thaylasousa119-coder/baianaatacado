"use server";
import { redirect } from "next/navigation";
import { audit } from "./audit";
import { clientIp, currentCustomer, hashPassword, passwordProblems, revokeAllSessions, verifyPassword } from "./auth";
import { isValidBRPhone, UFS } from "./br";
import { db } from "./db";
import { onlyDigits } from "./text";

const back = (k: "ok" | "erro", m: string) => redirect(`/conta?${k}=${encodeURIComponent(m)}`);

export async function updateAccountAction(fd: FormData) {
  const c = await currentCustomer();
  if (!c) redirect("/entrar");
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  if (!isValidBRPhone(g("whatsapp"))) back("erro", "WhatsApp inválido.");
  if (!UFS.includes(g("state"))) back("erro", "Estado inválido.");
  if ([g("storeName"), g("responsibleName"), g("street"), g("number"), g("district"), g("city")].some((v) => !v)) back("erro", "Preencha todos os campos obrigatórios.");
  if (onlyDigits(g("cep")).length !== 8) back("erro", "CEP inválido.");
  const before = { storeName: c.storeName, responsibleName: c.responsibleName, whatsapp: c.whatsapp, cep: c.cep, street: c.street, number: c.number, complement: c.complement, district: c.district, city: c.city, state: c.state, marketingConsent: c.marketingConsent };
  const after = {
    storeName: g("storeName").slice(0, 120), responsibleName: g("responsibleName").slice(0, 120), whatsapp: onlyDigits(g("whatsapp")), cep: onlyDigits(g("cep")),
    street: g("street").slice(0, 160), number: g("number").slice(0, 20), complement: g("complement").slice(0, 80) || null, district: g("district").slice(0, 80),
    city: g("city").slice(0, 80), state: g("state"), marketingConsent: fd.get("marketing") === "on",
  };
  await db.customer.update({ where: { id: c.id }, data: after });
  await audit({ type: "customer", id: c.id, name: c.storeName }, "customer.update_self", { entity: "Customer", entityId: c.id, before, after, ip: await clientIp() });
  back("ok", "Dados atualizados.");
}

export async function changePasswordAction(fd: FormData) {
  const c = await currentCustomer();
  if (!c) redirect("/entrar");
  const cur = String(fd.get("current") ?? "");
  const pw = String(fd.get("password") ?? "");
  if (!(await verifyPassword(cur, c.passwordHash))) back("erro", "Senha atual incorreta.");
  const p = passwordProblems(pw);
  if (p) back("erro", p);
  if (pw !== String(fd.get("password2") ?? "")) back("erro", "As senhas não conferem.");
  await db.customer.update({ where: { id: c.id }, data: { passwordHash: await hashPassword(pw) } });
  await revokeAllSessions({ customerId: c.id });
  await audit({ type: "customer", id: c.id, name: c.storeName }, "customer.password_change", { entity: "Customer", entityId: c.id, ip: await clientIp() });
  redirect("/entrar?ok=Senha+alterada.+Entre+novamente.");
}
