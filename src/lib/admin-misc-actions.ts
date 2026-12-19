"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { Department, StaffRole } from "@prisma/client";
import { audit } from "./audit";
import { clientIp, hashPassword, requireStaff, revokeAllSessions, verifyPassword } from "./auth";
import { generateTotpSecret, verifyTotp } from "./crypto";
import { db } from "./db";
import { PERMISSIONS, type Permission } from "./permissions";
import { getSettings, saveSettings, type SiteSettings } from "./settings";
import { onlyDigits, slugify } from "./text";
import { saveUpload, UploadError } from "./uploads";
import { isValidBRPhone } from "./br";

const to = (path: string, k: "ok" | "erro", m: string) => redirect(`${path}?${k}=${encodeURIComponent(m)}`);

// ---------------- Categorias ----------------
export async function categoryAction(fd: FormData) {
  const me = await requireStaff("catalog.categories");
  const op = String(fd.get("op"));
  const id = String(fd.get("id") ?? "");
  const P = "/painel/categorias";
  if (op === "create") {
    const name = String(fd.get("name") ?? "").trim();
    const department = String(fd.get("department")) as Department;
    if (name.length < 2 || !["ACESSORIOS", "PECAS"].includes(department)) to(P, "erro", "Informe nome e departamento.");
    let slug = slugify(name);
    if (await db.category.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36)}`;
    const parentId = String(fd.get("parentId") ?? "") || null;
    const max = await db.category.aggregate({ where: { department, parentId }, _max: { sortOrder: true } });
    const c = await db.category.create({ data: { name, slug, department, parentId, sortOrder: (max._max.sortOrder ?? 0) + 1 } });
    await audit({ type: "staff", id: me.id, name: me.name }, "category.create", { entity: "Category", entityId: c.id, after: { name } });
  } else if (op === "rename") {
    const name = String(fd.get("name") ?? "").trim();
    if (name.length < 2) to(P, "erro", "Nome inválido.");
    await db.category.update({ where: { id }, data: { name } });
    await audit({ type: "staff", id: me.id, name: me.name }, "category.rename", { entity: "Category", entityId: id, after: { name } });
  } else if (op === "toggle") {
    const c = await db.category.findUniqueOrThrow({ where: { id } });
    await db.category.update({ where: { id }, data: { hidden: !c.hidden } });
    await audit({ type: "staff", id: me.id, name: me.name }, c.hidden ? "category.show" : "category.hide", { entity: "Category", entityId: id });
  } else if (op === "up" || op === "down") {
    const c = await db.category.findUniqueOrThrow({ where: { id } });
    const sibs = await db.category.findMany({ where: { department: c.department, parentId: c.parentId }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
    const i = sibs.findIndex((s) => s.id === id);
    const j = op === "up" ? i - 1 : i + 1;
    if (sibs[j]) {
      [sibs[i], sibs[j]] = [sibs[j], sibs[i]];
      await db.$transaction(sibs.map((s, k) => db.category.update({ where: { id: s.id }, data: { sortOrder: k } })));
    }
  } else if (op === "image") {
    const f = fd.get("image");
    if (!(f instanceof File) || f.size === 0) to(P, "erro", "Escolha uma foto.");
    let url = "";
    try { url = (await saveUpload(f as File, { uploadedById: me.id })).url; } catch (e) { to(P, "erro", e instanceof UploadError ? e.message : "Falha no envio da foto."); }
    await db.category.update({ where: { id }, data: { imageUrl: url } });
    await audit({ type: "staff", id: me.id, name: me.name }, "category.image", { entity: "Category", entityId: id, after: { imageUrl: url } });
  } else if (op === "noimage") {
    await db.category.update({ where: { id }, data: { imageUrl: null } });
    await audit({ type: "staff", id: me.id, name: me.name }, "category.image", { entity: "Category", entityId: id, after: { imageUrl: null } });
  } else if (op === "delete") {
    const [products, children] = await Promise.all([db.product.count({ where: { categoryId: id } }), db.category.count({ where: { parentId: id } })]);
    if (products || children) to(P, "erro", "Só é possível excluir categoria sem produtos e sem subcategorias. Oculte-a ou mova os produtos antes.");
    const c = await db.category.delete({ where: { id } });
    await audit({ type: "staff", id: me.id, name: me.name }, "category.delete", { entity: "Category", entityId: id, before: { name: c.name } });
  }
  revalidatePath("/", "layout");
  to(P, "ok", "Categorias atualizadas.");
}

// ---------------- Banners ----------------
export async function bannerCreateAction(fd: FormData) {
  const me = await requireStaff("banners.manage");
  const P = "/painel/banners";
  const file = fd.get("media");
  if (!(file instanceof File) || file.size === 0) to(P, "erro", "Escolha uma foto ou vídeo.");
  let media: Awaited<ReturnType<typeof saveUpload>>;
  let mobile: Awaited<ReturnType<typeof saveUpload>> | null = null;
  try {
    media = await saveUpload(file as File, { allowVideo: true, uploadedById: me.id });
    const mf = fd.get("mobileMedia");
    if (mf instanceof File && mf.size > 0) mobile = await saveUpload(mf, { allowVideo: true, uploadedById: me.id });
  } catch (e) {
    to(P, "erro", e instanceof UploadError ? e.message : "Falha no envio.");
    return;
  }
  const g = (k: string) => String(fd.get(k) ?? "").trim() || null;
  const ctaUrl = g("ctaUrl");
  if (ctaUrl && !/^(\/|https:\/\/)/.test(ctaUrl)) to(P, "erro", "O link do botão deve começar com / ou https://");
  const max = await db.banner.aggregate({ _max: { sortOrder: true } });
  const b = await db.banner.create({
    data: {
      title: g("title"), subtitle: g("subtitle"), ctaLabel: g("ctaLabel"), ctaUrl, mediaType: media!.type, mediaUrl: media!.url, mobileMediaUrl: mobile?.url ?? null,
      startsAt: g("startsAt") ? new Date(`${g("startsAt")}T00:00:00-03:00`) : null, endsAt: g("endsAt") ? new Date(`${g("endsAt")}T23:59:59-03:00`) : null,
      sortOrder: (max._max.sortOrder ?? 0) + 1,
    },
  });
  await audit({ type: "staff", id: me.id, name: me.name }, "banner.create", { entity: "Banner", entityId: b.id, after: { title: b.title } });
  revalidatePath("/");
  to(P, "ok", "Banner publicado.");
}

export async function bannerAction(fd: FormData) {
  const me = await requireStaff("banners.manage");
  const id = String(fd.get("id"));
  const op = String(fd.get("op"));
  if (op === "toggle") {
    const b = await db.banner.findUniqueOrThrow({ where: { id } });
    await db.banner.update({ where: { id }, data: { active: !b.active } });
  } else if (op === "delete") {
    await db.banner.delete({ where: { id } });
  } else if (op === "up" || op === "down") {
    const all = await db.banner.findMany({ orderBy: { sortOrder: "asc" } });
    const i = all.findIndex((b) => b.id === id);
    const j = op === "up" ? i - 1 : i + 1;
    if (all[j]) {
      [all[i], all[j]] = [all[j], all[i]];
      await db.$transaction(all.map((b, k) => db.banner.update({ where: { id: b.id }, data: { sortOrder: k } })));
    }
  }
  await audit({ type: "staff", id: me.id, name: me.name }, `banner.${op}`, { entity: "Banner", entityId: id });
  revalidatePath("/");
  to("/painel/banners", "ok", "Banners atualizados.");
}

// ---------------- Equipe ----------------
function canManageTarget(me: { role: StaffRole }, targetRole: StaffRole) {
  // Só o Master cria/edita Master. Gestão cria/edita gestão e vendedores.
  return me.role === "MASTER" || targetRole !== "MASTER";
}

export async function staffCreateAction(fd: FormData) {
  const me = await requireStaff("staff.manage");
  const P = "/painel/equipe";
  const name = String(fd.get("name") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const role = String(fd.get("role")) as StaffRole;
  const pw = String(fd.get("password") ?? "");
  if (!["MASTER", "MANAGER", "SELLER"].includes(role) || !canManageTarget(me, role)) to(P, "erro", "Você não pode criar este tipo de conta.");
  if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) to(P, "erro", "Informe nome e e-mail válidos.");
  if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) to(P, "erro", "Senha provisória: mínimo 10 caracteres, com letras e números.");
  if (await db.staffUser.findUnique({ where: { email } })) to(P, "erro", "Já existe uma conta com este e-mail.");
  const u = await db.staffUser.create({ data: { name, email, role, passwordHash: await hashPassword(pw), createdById: me.id } });
  await audit({ type: "staff", id: me.id, name: me.name }, "staff.create", { entity: "StaffUser", entityId: u.id, after: { name, email, role }, ip: await clientIp() });
  redirect(`/painel/equipe/${u.id}?ok=${encodeURIComponent("Conta criada. Passe a senha provisória pessoalmente.")}`);
}

export async function staffUpdateAction(fd: FormData) {
  const me = await requireStaff("staff.manage");
  const id = String(fd.get("id"));
  const P = `/painel/equipe/${id}`;
  const u = await db.staffUser.findUniqueOrThrow({ where: { id } });
  const role = String(fd.get("role") ?? u.role) as StaffRole;
  if (!canManageTarget(me, u.role) || !canManageTarget(me, role)) to(P, "erro", "Somente a conta Master pode alterar uma conta Master.");
  if (u.id === me.id && role !== u.role) to(P, "erro", "Você não pode mudar o seu próprio papel.");
  if (u.role === "MASTER" && role !== "MASTER") {
    const masters = await db.staffUser.count({ where: { role: "MASTER", active: true } });
    if (masters <= 1) to(P, "erro", "Precisa existir pelo menos uma conta Master ativa.");
  }
  const all = Object.keys(PERMISSIONS) as Permission[];
  const checked = new Set(fd.getAll("perm").map(String));
  const { ROLE_PERMISSIONS } = await import("./permissions");
  const base = new Set(ROLE_PERMISSIONS[role]);
  const grants = all.filter((p) => checked.has(p) && !base.has(p));
  const revokes = all.filter((p) => !checked.has(p) && base.has(p));
  const before = { role: u.role, grants: u.grants, revokes: u.revokes, name: u.name };
  const after = { role, grants: role === "MASTER" ? [] : grants, revokes: role === "MASTER" ? [] : revokes, name: String(fd.get("name") ?? u.name).trim() || u.name };
  await db.staffUser.update({ where: { id }, data: after });
  await audit({ type: "staff", id: me.id, name: me.name }, "staff.permissions", { entity: "StaffUser", entityId: id, before, after, ip: await clientIp() });
  to(P, "ok", "Acessos atualizados.");
}

export async function staffStateAction(fd: FormData) {
  const me = await requireStaff("staff.manage");
  const id = String(fd.get("id"));
  const op = String(fd.get("op"));
  const P = `/painel/equipe/${id}`;
  const u = await db.staffUser.findUniqueOrThrow({ where: { id } });
  if (!canManageTarget(me, u.role)) to(P, "erro", "Somente a conta Master pode alterar uma conta Master.");
  if (u.id === me.id && op !== "reset2fa") to(P, "erro", "Use “Minha segurança” para a sua própria conta.");
  if (op === "deactivate") {
    if (u.role === "MASTER" && (await db.staffUser.count({ where: { role: "MASTER", active: true } })) <= 1) to(P, "erro", "Precisa existir pelo menos uma conta Master ativa.");
    await db.staffUser.update({ where: { id }, data: { active: false } });
    await revokeAllSessions({ staffId: id });
  } else if (op === "activate") {
    await db.staffUser.update({ where: { id }, data: { active: true } });
  } else if (op === "password") {
    const pw = String(fd.get("password") ?? "");
    if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) to(P, "erro", "Senha: mínimo 10 caracteres, com letras e números.");
    await db.staffUser.update({ where: { id }, data: { passwordHash: await hashPassword(pw), failedLogins: 0, lockedUntil: null } });
    await revokeAllSessions({ staffId: id });
  } else if (op === "reset2fa") {
    if (me.role !== "MASTER") to(P, "erro", "Só a conta Master pode desligar o 2FA de outra pessoa.");
    await db.staffUser.update({ where: { id }, data: { totpEnabled: false, totpSecret: null } });
    await revokeAllSessions({ staffId: id });
  } else if (op === "logout") {
    await revokeAllSessions({ staffId: id });
  }
  await audit({ type: "staff", id: me.id, name: me.name }, `staff.${op}`, { entity: "StaffUser", entityId: id, ip: await clientIp() });
  to(P, "ok", "Feito.");
}

// ---------------- Configurações ----------------
export async function settingsAction(fd: FormData) {
  const me = await requireStaff("settings.manage");
  const P = "/painel/configuracoes";
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const before = await getSettings();
  const wa = [g("whatsappAcessorios"), g("whatsappPecas")];
  if (!wa.every(isValidBRPhone)) to(P, "erro", "WhatsApp dos departamentos inválido.");
  const lists = (s: string) => s.split(/[\n,;]/).map((x) => x.trim()).filter(Boolean).slice(0, 20);
  const notifyEmails = lists(g("notifyEmails"));
  if (notifyEmails.some((e) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e))) to(P, "erro", "Há e-mail de notificação inválido.");
  const notifyWhatsapps = lists(g("notifyWhatsapps")).map(onlyDigits);
  if (notifyWhatsapps.some((n) => !isValidBRPhone(n))) to(P, "erro", "Há WhatsApp de notificação inválido.");
  const minOrder = g("minOrderValue").replace(/\./g, "").replace(",", ".");
  const patch: Partial<SiteSettings> = {
    heroHeadline: g("heroHeadline") || before.heroHeadline,
    heroText: g("heroText") || before.heroText,
    aboutText: g("aboutText") || before.aboutText,
    storeName: g("storeName"), address: g("address"), district: g("district"), city: g("city"), reference: g("reference"),
    mapsUrl: /^https:\/\//.test(g("mapsUrl")) ? g("mapsUrl") : before.mapsUrl,
    instagram: g("instagram").replace(/^@/, ""), hours: g("hours"), pickupInfo: g("pickupInfo") || before.pickupInfo, shippingInfo: g("shippingInfo") || before.shippingInfo,
    whatsappAcessorios: onlyDigits(wa[0]), whatsappPecas: onlyDigits(wa[1]),
    requireDocument: fd.get("requireDocument") === "on",
    minOrderValue: minOrder && Number(minOrder) > 0 ? Number(minOrder) : null,
    loginMaxAttempts: Math.min(20, Math.max(3, Number(g("loginMaxAttempts")) || 5)),
    loginLockMinutes: Math.min(240, Math.max(1, Number(g("loginLockMinutes")) || 15)),
    notifyEmails, notifyWhatsapps,
  };
  const logo = fd.get("logo");
  if (logo instanceof File && logo.size > 0) {
    try { patch.logoUrl = (await saveUpload(logo, { uploadedById: me.id })).url; } catch (e) { to(P, "erro", e instanceof UploadError ? e.message : "Falha no envio da logo."); }
  }
  if (fd.get("removeLogo") === "on") patch.logoUrl = null;
  for (const k of ["deptImageAcessorios", "deptImagePecas"] as const) {
    const f = fd.get(k);
    if (f instanceof File && f.size > 0) {
      try { patch[k] = (await saveUpload(f, { uploadedById: me.id })).url; } catch (e) { to(P, "erro", e instanceof UploadError ? e.message : "Falha no envio da foto."); }
    }
    if (fd.get(`remove_${k}`) === "on") patch[k] = null;
  }
  await saveSettings(patch);
  await audit({ type: "staff", id: me.id, name: me.name }, "settings.update", { entity: "Setting", entityId: "site", before, after: patch, ip: await clientIp() });
  revalidatePath("/", "layout");
  to(P, "ok", "Configurações salvas.");
}

// ---------------- Notificações ----------------
export async function notificationsReadAction() {
  await requireStaff();
  await db.notification.updateMany({ where: { readAt: null }, data: { readAt: new Date() } });
  redirect("/painel/notificacoes");
}

// ---------------- Minha segurança ----------------
export async function startTotpAction() {
  const me = await requireStaff();
  if (me.totpEnabled) to("/painel/seguranca", "erro", "O 2FA já está ativo.");
  await db.staffUser.update({ where: { id: me.id }, data: { totpSecret: generateTotpSecret() } });
  redirect("/painel/seguranca?etapa=ativar");
}

export async function confirmTotpAction(fd: FormData) {
  const me = await requireStaff();
  if (!me.totpSecret || !verifyTotp(me.totpSecret, String(fd.get("code") ?? ""))) redirect("/painel/seguranca?etapa=ativar&erro=" + encodeURIComponent("Código inválido. Confira a hora do celular e tente de novo."));
  await db.staffUser.update({ where: { id: me.id }, data: { totpEnabled: true } });
  await audit({ type: "staff", id: me.id, name: me.name }, "staff.2fa_enabled", { entity: "StaffUser", entityId: me.id, ip: await clientIp() });
  to("/painel/seguranca", "ok", "Verificação em duas etapas ativada.");
}

export async function disableTotpAction(fd: FormData) {
  const me = await requireStaff();
  if (!me.totpSecret || !verifyTotp(me.totpSecret, String(fd.get("code") ?? ""))) to("/painel/seguranca", "erro", "Código inválido.");
  await db.staffUser.update({ where: { id: me.id }, data: { totpEnabled: false, totpSecret: null } });
  await audit({ type: "staff", id: me.id, name: me.name }, "staff.2fa_disabled", { entity: "StaffUser", entityId: me.id, ip: await clientIp() });
  to("/painel/seguranca", "ok", "2FA desligado.");
}

export async function changeOwnPasswordAction(fd: FormData) {
  const me = await requireStaff();
  const pw = String(fd.get("password") ?? "");
  if (!(await verifyPassword(String(fd.get("current") ?? ""), me.passwordHash))) to("/painel/seguranca", "erro", "Senha atual incorreta.");
  if (pw.length < 10 || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) to("/painel/seguranca", "erro", "Mínimo 10 caracteres, com letras e números.");
  if (pw !== String(fd.get("password2") ?? "")) to("/painel/seguranca", "erro", "As senhas não conferem.");
  await db.staffUser.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(pw) } });
  await revokeAllSessions({ staffId: me.id });
  await audit({ type: "staff", id: me.id, name: me.name }, "staff.password_change", { entity: "StaffUser", entityId: me.id, ip: await clientIp() });
  redirect("/painel/entrar");
}
