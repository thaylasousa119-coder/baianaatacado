import type { CardProduct } from "@/components/ProductCard";
import type { QuickRow } from "@/components/QuickBuy";
import type { CustomerProduct } from "./customer-data";
import { isOnPromo, unitPrice } from "./pricing";

export function toCard(p: CustomerProduct): CardProduct {
  const prices = p.variants.map((v) => ({ now: Number(unitPrice(v, [], 1)), base: Number(v.wholesalePrice), promo: isOnPromo(v) }));
  const min = prices.length ? prices.reduce((a, b) => (b.now < a.now ? b : a)) : null;
  return {
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    isNew: p.isNew,
    images: p.images.map((i) => i.url),
    price: min ? { from: min.now, original: min.promo ? min.base : null, promo: prices.some((x) => x.promo), variants: p.variants.length } : null,
  };
}

export function toQuickRows(p: CustomerProduct): QuickRow[] {
  return p.variants.map((v) => {
    const promo = isOnPromo(v);
    return {
      variantId: v.id,
      productName: p.name,
      productSlug: p.slug,
      sku: v.sku,
      model: v.model,
      color: v.color,
      price: Number(unitPrice(v, [], 1)),
      originalPrice: promo ? Number(v.wholesalePrice) : null,
      stock: v.stock,
      minQty: v.minQty,
      tiers: v.priceTiers.map((t) => ({ minQty: t.minQty, price: Number(t.price) })),
    };
  });
}
