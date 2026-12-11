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
  shippingInfo: string;
  /** Fotos opcionais dos cartões de departamento na página inicial. */
  deptImageAcessorios: string | null;
  deptImagePecas: string | null;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  brandName: "Baiana Celular",
  brandTagline: "Atacado Digital",
  foundedYear: 2013,
  logoUrl: null,
  heroHeadline: "Tecnologia premium para a sua loja vender mais.",
  heroText: "Acessórios e peças no atacado, com a curadoria de quem conhece o balcão.",
  aboutText:
    "Começamos em 2013, em Mossoró, atendendo no balcão. Hoje abastecemos lojas e assistências técnicas do Brasil inteiro com a mesma curadoria e o mesmo cuidado.",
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
    "Seu pedido fica separado na loja. Retire pessoalmente ou envie alguém de confiança: basta informar o nome no pedido.",
  shippingInfo: "Enviamos para todo o Brasil. Frete e prazo são combinados com o nosso time no WhatsApp.",
  deptImageAcessorios: null,
  deptImagePecas: null,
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
