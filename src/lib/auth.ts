import "server-only";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Customer, StaffUser } from "@prisma/client";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";
import { getSettings } from "./settings";
import { can, effectivePermissions, type Permission } from "./permissions";

export const CUSTOMER_COOKIE = "ba_session";
export const STAFF_COOKIE = "ba_admin";
const CUSTOMER_TTL_MS = 7 * 24 * 3600 * 1000;
const STAFF_TTL_MS = 12 * 3600 * 1000;
const BCRYPT_COST = 12;

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, BCRYPT_COST);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}
// Hash fixo para gastar o mesmo tempo quando o e-mail não existe (evita descobrir e-mails cadastrados).
let dummyHash: Promise<string> | null = null;
function dummy() {
  dummyHash ??= bcrypt.hash("tempo-constante", BCRYPT_COST);
  return dummyHash;
}

export function passwordProblems(pw: string): string | null {
  if (pw.length < 8) return "A senha precisa ter pelo menos 8 caracteres.";
  if (pw.length > 128) return "Senha longa demais.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Use letras e números na senha.";
  return null;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

async function userAgent(): Promise<string | null> {
  return (await headers()).get("user-agent")?.slice(0, 300) ?? null;
}

const secureCookies = process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1";

async function createSession(kind: "customer" | "staff", userId: string, pending2fa = false) {
  const token = randomToken();
  const ttl = kind === "customer" ? CUSTOMER_TTL_MS : STAFF_TTL_MS;
  await db.session.create({
    data: {
      tokenHash: sha256(token),
      customerId: kind === "customer" ? userId : null,
      staffId: kind === "staff" ? userId : null,
      pending2fa,
      ip: await clientIp(),
      userAgent: await userAgent(),
      expiresAt: new Date(Date.now() + ttl),
    },
  });
  (await cookies()).set(kind === "customer" ? CUSTOMER_COOKIE : STAFF_COOKIE, token, {
    httpOnly: true,
    secure: secureCookies,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(ttl / 1000),
  });
}

async function readSession(kind: "customer" | "staff") {
  const token = (await cookies()).get(kind === "customer" ? CUSTOMER_COOKIE : STAFF_COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { customer: kind === "customer", staff: kind === "staff" },
  });
  if (!s || s.revokedAt || s.expiresAt < new Date()) return null;
  return s;
}

export async function destroySession(kind: "customer" | "staff") {
  const jar = await cookies();
  const name = kind === "customer" ? CUSTOMER_COOKIE : STAFF_COOKIE;
  const token = jar.get(name)?.value;
  if (token) await db.session.updateMany({ where: { tokenHash: sha256(token) }, data: { revokedAt: new Date() } });
  jar.delete(name);
}

export async function revokeAllSessions(where: { customerId?: string; staffId?: string }) {
  await db.session.updateMany({ where: { ...where, revokedAt: null }, data: { revokedAt: new Date() } });
}

// ---------------- Lojista ----------------

export async function currentCustomer(): Promise<Customer | null> {
  const s = await readSession("customer");
  return s?.customer ?? null;
}

/** Só lojista aprovado e autenticado passa. Usado em toda página/ação com preço ou estoque. */
export async function requireApprovedCustomer(): Promise<Customer> {
  const c = await currentCustomer();
  if (!c) redirect("/entrar");
  if (c.status !== "APPROVED") redirect("/conta/status");
  return c;
}

type LoginResult = { ok: true; userId: string } | { ok: false; error: string };

async function checkLock(lockedUntil: Date | null): Promise<string | null> {
  if (lockedUntil && lockedUntil > new Date()) {
    const min = Math.ceil((lockedUntil.getTime() - Date.now()) / 60000);
    return `Acesso bloqueado temporariamente por excesso de tentativas. Tente de novo em ${min} min.`;
  }
  return null;
}

export async function loginCustomer(emailRaw: string, password: string): Promise<LoginResult> {
  const email = emailRaw.trim().toLowerCase();
  const settings = await getSettings();
  const c = await db.customer.findUnique({ where: { email } });
  if (!c) {
    await verifyPassword(password, await dummy());
    return { ok: false, error: "E-mail ou senha incorretos." };
  }
  const locked = await checkLock(c.lockedUntil);
  if (locked) return { ok: false, error: locked };
  const ok = await verifyPassword(password, c.passwordHash);
  if (!ok) {
    const failed = c.failedLogins + 1;
    const lock = failed >= settings.loginMaxAttempts;
    await db.customer.update({
      where: { id: c.id },
      data: {
        failedLogins: lock ? 0 : failed,
        lockedUntil: lock ? new Date(Date.now() + settings.loginLockMinutes * 60000) : null,
      },
    });
    return { ok: false, error: lock ? `Muitas tentativas. Acesso bloqueado por ${settings.loginLockMinutes} minutos.` : "E-mail ou senha incorretos." };
  }
  if (c.status === "BLOCKED") return { ok: false, error: "Seu acesso está bloqueado. Fale com a Baiana Celular." };
  await db.customer.update({ where: { id: c.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await createSession("customer", c.id);
  return { ok: true, userId: c.id };
}

// ---------------- Equipe ----------------

export type StaffContext = StaffUser & { perms: Set<Permission> };

export async function currentStaff(opts: { allowPending2fa?: boolean } = {}): Promise<StaffContext | null> {
  const s = await readSession("staff");
  if (!s?.staff || !s.staff.active) return null;
  if (s.pending2fa && !opts.allowPending2fa) return null;
  return { ...s.staff, perms: effectivePermissions(s.staff) };
}

/** Exige login de equipe e, se informada, a permissão. Sem permissão: página 403. */
export async function requireStaff(perm?: Permission): Promise<StaffContext> {
  const s = await currentStaff();
  if (!s) redirect("/painel/entrar");
  if (perm && !can(s, perm)) redirect("/painel/sem-permissao");
  return s;
}

export async function loginStaff(emailRaw: string, password: string): Promise<LoginResult & { needs2fa?: boolean }> {
  const email = emailRaw.trim().toLowerCase();
  const settings = await getSettings();
  const u = await db.staffUser.findUnique({ where: { email } });
  if (!u || !u.active) {
    await verifyPassword(password, await dummy());
    return { ok: false, error: "E-mail ou senha incorretos." };
  }
  const locked = await checkLock(u.lockedUntil);
  if (locked) return { ok: false, error: locked };
  if (!(await verifyPassword(password, u.passwordHash))) {
    const failed = u.failedLogins + 1;
    const lock = failed >= settings.loginMaxAttempts;
    await db.staffUser.update({
      where: { id: u.id },
      data: {
        failedLogins: lock ? 0 : failed,
        lockedUntil: lock ? new Date(Date.now() + settings.loginLockMinutes * 60000) : null,
      },
    });
    return { ok: false, error: lock ? `Muitas tentativas. Acesso bloqueado por ${settings.loginLockMinutes} minutos.` : "E-mail ou senha incorretos." };
  }
  await db.staffUser.update({ where: { id: u.id }, data: { failedLogins: 0, lockedUntil: null } });
  await createSession("staff", u.id, u.totpEnabled);
  if (!u.totpEnabled) await db.staffUser.update({ where: { id: u.id }, data: { lastLoginAt: new Date() } });
  return { ok: true, userId: u.id, needs2fa: u.totpEnabled };
}

export async function completeStaff2fa(): Promise<void> {
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  if (!token) return;
  const s = await db.session.update({ where: { tokenHash: sha256(token) }, data: { pending2fa: false } });
  if (s.staffId) await db.staffUser.update({ where: { id: s.staffId }, data: { lastLoginAt: new Date() } });
}

export { createSession };
