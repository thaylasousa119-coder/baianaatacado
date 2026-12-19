import { Prisma } from "@prisma/client";

const fmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function brl(v: Prisma.Decimal | number | string | null | undefined): string {
  if (v === null || v === undefined) return "—";
  return fmt.format(Number(v));
}

export function dec(v: number | string): Prisma.Decimal {
  return new Prisma.Decimal(v);
}

/** Converte "1.234,56" ou "1234.56" em Decimal. Retorna null se inválido. */
export function parseMoney(input: string | null | undefined): Prisma.Decimal | null {
  if (input === null || input === undefined) return null;
  const s = String(input).trim();
  if (!s) return null;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;
  return new Prisma.Decimal(normalized);
}

/** Preço por unidade: zero quer dizer "sob consulta" (ex.: frontais lançados sem preço). */
export function brlUn(v: Prisma.Decimal | number | string | null | undefined): string {
  if (v !== null && v !== undefined && Number(v) === 0) return "Sob consulta";
  return brl(v);
}
