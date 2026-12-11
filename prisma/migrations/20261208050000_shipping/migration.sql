-- Envio para todo o Brasil (frete combinado no WhatsApp)
ALTER TYPE "PickupMethod" ADD VALUE IF NOT EXISTS 'SHIPPING' BEFORE 'STORE_PICKUP';
ALTER TABLE "Order" ADD COLUMN "shippingAddress" TEXT;
