import { Prisma } from "@prisma/client";
import { db } from "./db";
import { sha256 } from "./crypto";

/** JSON com chaves ordenadas: o Postgres (jsonb) reordena chaves, então o hash usa forma canônica. */
function canonical(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(",")}}`;
}

type Actor = { type: "staff" | "customer" | "system"; id?: string | null; name?: string | null };

function toJson(v: unknown): Prisma.InputJsonValue | undefined {
  if (v === undefined || v === null) return undefined;
  return JSON.parse(JSON.stringify(v, (_k, val) => (typeof val === "bigint" ? val.toString() : val)));
}

/**
 * Grava um evento na trilha de auditoria. Cada registro guarda o hash do anterior,
 * então qualquer alteração direta no banco quebra a corrente e é detectável (ver verifyAuditChain).
 * Um advisory lock serializa as gravações para a corrente não bifurcar.
 */
export async function audit(
  actor: Actor,
  action: string,
  data: { entity?: string; entityId?: string; before?: unknown; after?: unknown; reason?: string | null; ip?: string | null } = {},
) {
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(424242)`;
    const last = await tx.auditLog.findFirst({ orderBy: { id: "desc" }, select: { hash: true } });
    const createdAt = new Date();
    const payload = {
      actorType: actor.type,
      actorId: actor.id ?? null,
      actorName: actor.name ?? null,
      action,
      entity: data.entity ?? null,
      entityId: data.entityId ?? null,
      before: toJson(data.before) ?? null,
      after: toJson(data.after) ?? null,
      reason: data.reason ?? null,
      ip: data.ip ?? null,
      createdAt: createdAt.toISOString(),
    };
    const prevHash = last?.hash ?? null;
    const hash = sha256((prevHash ?? "") + canonical(payload));
    await tx.auditLog.create({
      data: {
        actorType: payload.actorType,
        actorId: payload.actorId,
        actorName: payload.actorName,
        action,
        entity: payload.entity,
        entityId: payload.entityId,
        before: payload.before ?? Prisma.JsonNull,
        after: payload.after ?? Prisma.JsonNull,
        reason: payload.reason,
        ip: payload.ip,
        prevHash,
        hash,
        createdAt,
      },
    });
  });
}

/** Recalcula a corrente inteira. Retorna o id do primeiro registro adulterado, ou null. */
export async function verifyAuditChain(): Promise<{ ok: boolean; brokenAt: string | null; total: number }> {
  const rows = await db.auditLog.findMany({ orderBy: { id: "asc" } });
  let prev: string | null = null;
  for (const r of rows) {
    const payload = {
      actorType: r.actorType,
      actorId: r.actorId,
      actorName: r.actorName,
      action: r.action,
      entity: r.entity,
      entityId: r.entityId,
      before: r.before ?? null,
      after: r.after ?? null,
      reason: r.reason,
      ip: r.ip,
      createdAt: r.createdAt.toISOString(),
    };
    const expected = sha256((prev ?? "") + canonical(payload));
    if (r.prevHash !== prev || r.hash !== expected) return { ok: false, brokenAt: r.id.toString(), total: rows.length };
    prev = r.hash;
  }
  return { ok: true, brokenAt: null, total: rows.length };
}
