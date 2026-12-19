-- Thay (19/12): película de cerâmica (Privacidade e 9D comum) passa a R$ 9,50.
UPDATE "Variant" v SET "wholesalePrice" = 9.50, "updatedAt" = NOW()
FROM "Product" p
WHERE v."productId" = p.id AND p.slug IN ('pelicula-ceramica-privacidade', 'pelicula-ceramica-9d');
