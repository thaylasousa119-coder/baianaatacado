import "server-only";
import QRCode from "qrcode";
import { totpUri } from "./crypto";

export function totpQr(secret: string, email: string) {
  return QRCode.toDataURL(totpUri(secret, email), { margin: 1, width: 220, color: { dark: "#071B3C", light: "#FFFFFF" } });
}
