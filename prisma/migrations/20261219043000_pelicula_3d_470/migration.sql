-- Pedido da Thay (19/12/2026): todas as películas 3D do site passam a R$ 4,70.
UPDATE "Variant" v
SET "wholesalePrice" = 4.70, "updatedAt" = NOW()
FROM "Product" p
LEFT JOIN "Category" c ON c.id = p."categoryId"
WHERE v."productId" = p.id
  AND (c.slug = 'pelicula-3d' OR p.slug LIKE 'pelicula-3d%');
