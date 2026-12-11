import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { isValidCNPJ, isValidCPF, isValidBRPhone, formatDocument, waNumber } from "@/lib/br";
import { base32Decode, base32Encode, generateTotpSecret, totpCode, verifyTotp } from "@/lib/crypto";
import { parseMoney } from "@/lib/money";
import { unitPrice, isOnPromo } from "@/lib/pricing";
import { effectivePermissions, can } from "@/lib/permissions";
import { normalize } from "@/lib/text";

describe("documentos brasileiros", () => {
  it("valida CPF", () => {
    expect(isValidCPF("529.982.247-25")).toBe(true);
    expect(isValidCPF("529.982.247-24")).toBe(false);
    expect(isValidCPF("111.111.111-11")).toBe(false);
  });
  it("valida CNPJ", () => {
    expect(isValidCNPJ("11.222.333/0001-81")).toBe(true);
    expect(isValidCNPJ("11.222.333/0001-80")).toBe(false);
  });
  it("valida e formata WhatsApp", () => {
    expect(isValidBRPhone("(84) 98133-1277")).toBe(true);
    expect(isValidBRPhone("5584981331277")).toBe(true);
    expect(isValidBRPhone("98133-1277")).toBe(false);
    expect(waNumber("84981331277")).toBe("5584981331277");
    expect(formatDocument("52998224725")).toBe("529.982.247-25");
  });
});

describe("TOTP (RFC 6238)", () => {
  it("bate com o vetor de teste oficial (SHA1, T=59)", () => {
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    // RFC 6238: 94287082 para 8 dígitos -> últimos 6 = 287082
    expect(totpCode(secret, 59_000)).toBe("287082");
  });
  it("aceita o código atual e rejeita outro", () => {
    const s = generateTotpSecret();
    expect(verifyTotp(s, totpCode(s))).toBe(true);
    expect(verifyTotp(s, "000000") && totpCode(s) !== "000000").toBe(false);
    expect(base32Decode(base32Encode(Buffer.from("abc"))).toString()).toBe("abc");
  });
});

describe("preços", () => {
  const v = { wholesalePrice: new Prisma.Decimal("20.00"), promoPrice: null, promoUntil: null };
  it("usa atacado por padrão", () => expect(unitPrice(v).toString()).toBe("20"));
  it("aplica faixa por quantidade", () => {
    const tiers = [{ minQty: 10, price: new Prisma.Decimal("18") }, { minQty: 50, price: new Prisma.Decimal("16.5") }];
    expect(unitPrice(v, tiers, 9).toString()).toBe("20");
    expect(unitPrice(v, tiers, 10).toString()).toBe("18");
    expect(unitPrice(v, tiers, 60).toString()).toBe("16.5");
  });
  it("promoção vale só dentro da validade", () => {
    const p = { ...v, promoPrice: new Prisma.Decimal("15"), promoUntil: new Date(Date.now() + 86400000) };
    expect(unitPrice(p).toString()).toBe("15");
    expect(isOnPromo(p)).toBe(true);
    const expired = { ...p, promoUntil: new Date(Date.now() - 1000) };
    expect(unitPrice(expired).toString()).toBe("20");
  });
  it("lê valores em reais", () => {
    expect(parseMoney("1.234,56")?.toString()).toBe("1234.56");
    expect(parseMoney("18,9")?.toString()).toBe("18.9");
    expect(parseMoney("abc")).toBeNull();
    expect(parseMoney("-5")).toBeNull();
  });
});

describe("permissões", () => {
  it("vendedor aprova cliente e cancela pedido, mas não mexe em preço nem vê custo", () => {
    const s = { role: "SELLER" as const, grants: [], revokes: [] };
    expect(can(s, "customers.approve")).toBe(true);
    expect(can(s, "orders.cancel")).toBe(true);
    expect(can(s, "products.prices")).toBe(false);
    expect(can(s, "products.cost")).toBe(false);
    expect(can(s, "staff.manage")).toBe(false);
  });
  it("acessos individuais somam e retiram", () => {
    const s = { role: "SELLER" as const, grants: ["customers.block"], revokes: ["orders.cancel"] };
    const p = effectivePermissions(s);
    expect(p.has("customers.block")).toBe(true);
    expect(p.has("orders.cancel")).toBe(false);
  });
  it("Master nunca perde acesso", () => {
    expect(can({ role: "MASTER", grants: [], revokes: ["audit.view"] }, "audit.view")).toBe(true);
  });
});

describe("busca", () => {
  it("normaliza acentos e símbolos", () => expect(normalize("Película Cerâmica 9D / iPhone")).toBe("pelicula ceramica 9d iphone"));
});
