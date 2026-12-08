import { Prisma, type PriceTier, type Variant } from "@prisma/client";

/** Preço unitário efetivo: promoção válida, senão faixa por quantidade, senão preço de atacado. O menor vale. */
export function unitPrice(v: Pick<Variant, "wholesalePrice" | "promoPrice" | "promoUntil">, tiers: Pick<PriceTier, "minQty" | "price">[] = [], qty = 1, now = new Date()): Prisma.Decimal {
  let price = new Prisma.Decimal(v.wholesalePrice);
  const tier = [...tiers].sort((a, b) => b.minQty - a.minQty).find((t) => qty >= t.minQty);
  if (tier && new Prisma.Decimal(tier.price).lt(price)) price = new Prisma.Decimal(tier.price);
  if (v.promoPrice && (!v.promoUntil || v.promoUntil > now) && new Prisma.Decimal(v.promoPrice).lt(price)) {
    price = new Prisma.Decimal(v.promoPrice);
  }
  return price;
}

export function isOnPromo(v: Pick<Variant, "wholesalePrice" | "promoPrice" | "promoUntil">, now = new Date()) {
  return Boolean(v.promoPrice && (!v.promoUntil || v.promoUntil > now) && new Prisma.Decimal(v.promoPrice).lt(v.wholesalePrice));
}
