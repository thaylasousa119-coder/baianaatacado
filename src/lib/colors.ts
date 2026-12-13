import "server-only";
import { db } from "./db";

export type ColorInfo = { hex: string; family: string };

/** Mapa nome da cor -> HEX/família, da biblioteca de cores. Cores fora da biblioteca ficam sem amostra. */
export async function colorMap(names: (string | null)[]): Promise<Record<string, ColorInfo>> {
  const wanted = [...new Set(names.filter((n): n is string => !!n))];
  if (!wanted.length) return {};
  const rows = await db.color.findMany({ where: { name: { in: wanted, mode: "insensitive" } }, select: { name: true, hex: true, family: true } });
  const out: Record<string, ColorInfo> = {};
  for (const w of wanted) {
    const r = rows.find((x) => x.name.toLowerCase() === w.toLowerCase());
    if (r) out[w] = { hex: r.hex, family: r.family };
  }
  return out;
}
