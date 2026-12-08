import { db } from "./db";
import { sendEmail } from "./mailer";
import { getSettings } from "./settings";
import { waNumber } from "./br";

export function whatsappApiConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_TEMPLATE);
}

/**
 * Mensagem para a administração pela WhatsApp Cloud API (Meta).
 * A Meta exige um modelo (template) aprovado para mensagens iniciadas pela empresa.
 * O modelo precisa ter um parâmetro de texto no corpo. Sem configuração, nada é enviado.
 */
async function sendWhatsappAlert(to: string, text: string): Promise<boolean> {
  if (!whatsappApiConfigured()) return false;
  const version = process.env.WHATSAPP_API_VERSION || "v21.0";
  try {
    const res = await fetch(`https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: waNumber(to),
        type: "template",
        template: {
          name: process.env.WHATSAPP_TEMPLATE,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANG || "pt_BR" },
          components: [{ type: "body", parameters: [{ type: "text", text: text.slice(0, 1000) }] }],
        },
      }),
    });
    if (!res.ok) console.error("[whatsapp] falha", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("[whatsapp] erro", e);
    return false;
  }
}

/** Notifica a administração: sempre no painel; por e-mail e WhatsApp quando configurados. */
export async function notifyAdmins(type: string, title: string, body: string, link?: string) {
  await db.notification.create({ data: { type, title, body, link } });
  const s = await getSettings();
  const appUrl = process.env.APP_URL ?? "";
  const full = `${title}\n\n${body}${link ? `\n\n${appUrl}${link}` : ""}`;
  await Promise.allSettled([
    ...s.notifyEmails.map((e) => sendEmail(e, `[Baiana Atacado] ${title}`, full)),
    ...s.notifyWhatsapps.map((n) => sendWhatsappAlert(n, `${title} — ${body}`)),
  ]);
}
