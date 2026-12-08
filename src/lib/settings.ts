import { db } from "./db";

export type SiteSettings = {
  brandName: string;
  brandTagline: string;
  foundedYear: number;
  logoUrl: string | null;
  heroHeadline: string;
  heroText: string;
  aboutText: string;
  storeName: string;
  address: string;
  district: string;
  city: string;
  reference: string;
  mapsUrl: string;
  instagram: string;
  hours: string;
  whatsappAcessorios: string;
  whatsappPecas: string;
  requireDocument: boolean;
  minOrderValue: number | null;
  loginMaxAttempts: number;
  loginLockMinutes: number;
  notifyEmails: string[];
  notifyWhatsapps: string[];
  pickupInfo: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: "Baiana Celular",
  brandTagline: "Atacado Digital",
  foundedYear: 2013,
  logoUrl: null,
  heroHeadline: "O melhor da tecnologia, em escala para o seu negócio.",
  heroText:
    "Acessórios premium, linha Apple e peças para assistência técnica. Atacado exclusivo para lojistas, revendedores e assistências.",
  aboutText:
    "Desde 2013, a Baiana Celular conecta pessoas ao melhor da tecnologia em Mossoró. O atacado nasce dessa história: curadoria de produtos, estoque real e atendimento de quem conhece o balcão do lojista.",
  storeName: "Baiana Celular Atacado — Loja 2",
  address: "TED Mall, Avenida Rio Branco, 272",
  district: "Bom Jardim",
  city: "Mossoró–RN",
  reference: "Em frente ao Vuco Vuco",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=TED+Mall+Avenida+Rio+Branco+272+Mossor%C3%B3+RN",
  instagram: "baianacelular.atacado",
  hours: "",
  whatsappAcessorios: "84981331277",
  whatsappPecas: "84981063106",
  requireDocument: true,
  minOrderValue: null,
  loginMaxAttempts: 5,
  loginLockMinutes: 15,
  notifyEmails: [],
  notifyWhatsapps: [],
  pickupInfo:
    "Pedidos são separados na loja. Você pode retirar pessoalmente ou enviar alguém (táxi, motoboy ou funcionário) informando o nome no pedido.",
};

const KEY = "site";
let cache: { at: number; value: SiteSettings } | null = null;

export async function getSettings(): Promise<SiteSettings> {
  if (cache && Date.now() - cache.at < 15_000) return cache.value;
  const row = await db.setting.findUnique({ where: { key: KEY } });
  const value = { ...DEFAULT_SETTINGS, ...((row?.value as Partial<SiteSettings>) ?? {}) };
  cache = { at: Date.now(), value };
  return value;
}

export async function saveSettings(patch: Partial<SiteSettings>): Promise<SiteSettings> {
  const current = await getSettings();
  const value = { ...current, ...patch };
  await db.setting.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } });
  cache = null;
  return value;
}

export function invalidateSettingsCache() {
  cache = null;
}
