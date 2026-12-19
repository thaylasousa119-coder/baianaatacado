import nodemailer from "nodemailer";

export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
}

/**
 * Envia e-mail via SMTP. Se o SMTP não estiver configurado, NÃO finge enviar:
 * retorna { sent: false } e quem chamou decide o que mostrar.
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<{ sent: boolean; error?: string }> {
  if (!emailConfigured()) return { sent: false, error: "SMTP não configurado" };
  try {
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
    await transport.sendMail({ from: process.env.SMTP_FROM, to, subject, text });
    return { sent: true };
  } catch (e) {
    console.error("[email] falha", e);
    return { sent: false, error: e instanceof Error ? e.message : "erro" };
  }
}
