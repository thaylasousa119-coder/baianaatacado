import "server-only";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { db } from "./db";

export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./uploads");

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
const VIDEO_TYPES: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm" };
const MAX_IMAGE = 15 * 1024 * 1024;
const MAX_VIDEO = 80 * 1024 * 1024;

/** Confere a assinatura real do arquivo; não confia só no tipo enviado pelo navegador. */
function sniff(buf: Buffer): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.subarray(4, 8).toString() === "ftyp") {
    const brand = buf.subarray(8, 12).toString();
    if (brand === "avif" || brand === "avis") return "image/avif";
    return "video/mp4";
  }
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return "video/webm";
  return null;
}

export class UploadError extends Error {}

/**
 * Salva uma foto ou vídeo. Fotos são convertidas para WebP (máx. 1800px) para carregar rápido no celular;
 * o arquivo original é guardado também, sem alteração de cor ou detalhe.
 */
export async function saveUpload(file: File, opts: { allowVideo?: boolean; uploadedById?: string } = {}): Promise<{ url: string; type: "IMAGE" | "VIDEO" }> {
  if (!file || file.size === 0) throw new UploadError("Arquivo vazio.");
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) throw new UploadError("Formato não aceito. Use JPG, PNG, WebP, AVIF, MP4 ou WebM.");
  const isVideo = mime in VIDEO_TYPES;
  if (isVideo && !opts.allowVideo) throw new UploadError("Vídeo não é permitido aqui.");
  if (!isVideo && buf.length > MAX_IMAGE) throw new UploadError("Imagem maior que 15 MB.");
  if (isVideo && buf.length > MAX_VIDEO) throw new UploadError("Vídeo maior que 80 MB.");

  const hash = createHash("sha256").update(buf).digest("hex");
  const existing = await db.mediaFile.findFirst({ where: { sha256: hash } });
  if (existing) return { url: `/media/${existing.path}`, type: isVideo ? "VIDEO" : "IMAGE" };

  const now = new Date();
  const dir = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  await mkdir(path.join(UPLOAD_DIR, dir), { recursive: true });
  const base = hash.slice(0, 24);
  const ext = IMAGE_TYPES[mime] ?? VIDEO_TYPES[mime];
  await writeFile(path.join(UPLOAD_DIR, dir, `${base}.orig.${ext}`), buf);

  let rel = `${dir}/${base}.orig.${ext}`;
  let outMime = mime;
  let size = buf.length;
  if (!isVideo) {
    try {
      const sharp = (await import("sharp")).default;
      const out = await sharp(buf).rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
      rel = `${dir}/${base}.webp`;
      outMime = "image/webp";
      size = out.length;
      await writeFile(path.join(UPLOAD_DIR, rel), out);
    } catch (e) {
      console.error("[upload] sharp indisponível, usando original", e);
    }
  }
  await db.mediaFile.create({ data: { path: rel, originalName: file.name?.slice(0, 200), mime: outMime, size, sha256: hash, uploadedById: opts.uploadedById } });
  return { url: `/media/${rel}`, type: isVideo ? "VIDEO" : "IMAGE" };
}

export function mimeForPath(p: string): string {
  const ext = p.split(".").pop()?.toLowerCase();
  return (
    { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", mp4: "video/mp4", webm: "video/webm" } as Record<string, string>
  )[ext ?? ""] ?? "application/octet-stream";
}
