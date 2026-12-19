"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { audit } from "./audit";
import { requireStaff } from "./auth";
import { db } from "./db";

const P = "/painel/cores";
const to = (k: "ok" | "erro", m: string, hash = "") => redirect(`${P}?${k}=${encodeURIComponent(m)}${hash}`);
const HEX = /^#[0-9A-Fa-f]{6}$/;

/** Biblioteca de cores: criar, editar (renomear atualiza variações e fotos), ativar/desativar. */
export async function colorAction(fd: FormData) {
  const me = await requireStaff("products.edit");
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const op = g("op");
  const name = g("name").replace(/\s+/g, " ");
  const hex = g("hex").toUpperCase();
  const family = g("family") === "__nova" ? g("newFamily") : g("family");
  const supplierRef = g("supplierRef") || null;
  const who = { type: "staff" as const, id: me.id, name: me.name };

  if (op === "create" || op === "save") {
    if (name.length < 2 || name.length > 40) to("erro", "Nome da cor: de 2 a 40 letras.");
    if (!HEX.test(hex)) to("erro", "Código HEX inválido. Exemplo: #171717");
    if (family.length < 2 || family.length > 40) to("erro", "Informe a família da cor.");
  }
  if (op === "create") {
    if (await db.color.findFirst({ where: { name: { equals: name, mode: "insensitive" } } })) to("erro", `A cor "${name}" já existe.`);
    const max = await db.color.aggregate({ _max: { sortOrder: true } });
    const c = await db.color.create({ data: { name, hex, family, supplierRef, sortOrder: (max._max.sortOrder ?? 0) + 1 } });
    await audit(who, "color.create", { entity: "Color", entityId: c.id, after: { name, hex, family } });
    revalidatePath("/catalogo");
    to("ok", `Cor "${name}" criada.`);
  }
  const id = g("id");
  const old = await db.color.findUnique({ where: { id } });
  if (!old) to("erro", "Cor não encontrada.");
  if (op === "save") {
    if (name.toLowerCase() !== old!.name.toLowerCase() && (await db.color.findFirst({ where: { name: { equals: name, mode: "insensitive" }, id: { not: id } } }))) to("erro", `A cor "${name}" já existe.`);
    await db.$transaction([
      db.color.update({ where: { id }, data: { name, hex, family, supplierRef } }),
      // Renomear a cor leva junto as variações e fotos que usam o nome antigo.
      ...(name !== old!.name ? [db.variant.updateMany({ where: { color: old!.name }, data: { color: name } }), db.productImage.updateMany({ where: { color: old!.name }, data: { color: name } })] : []),
    ]);
    await audit(who, "color.update", { entity: "Color", entityId: id, before: { name: old!.name, hex: old!.hex, family: old!.family, supplierRef: old!.supplierRef }, after: { name, hex, family, supplierRef } });
  } else if (op === "toggle") {
    await db.color.update({ where: { id }, data: { active: !old!.active } });
    await audit(who, old!.active ? "color.disable" : "color.enable", { entity: "Color", entityId: id });
  }
  revalidatePath("/catalogo");
  to("ok", "Cor salva.", `#c-${id}`);
}
