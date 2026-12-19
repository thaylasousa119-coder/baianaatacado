import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR, mimeForPath } from "@/lib/uploads";

// Serve fotos e vídeos enviados pelo painel. Fotos de produto não são sigilosas; preços nunca passam por aqui.
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  if (parts.some((p) => p.includes("..") || p.includes("\0"))) return new Response("Not found", { status: 404 });
  const full = path.join(UPLOAD_DIR, ...parts);
  if (!full.startsWith(UPLOAD_DIR + path.sep)) return new Response("Not found", { status: 404 });
  try {
    const st = await stat(full);
    const mime = mimeForPath(full);
    const range = req.headers.get("range");
    const headers: Record<string, string> = {
      "Content-Type": mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Accept-Ranges": "bytes",
    };
    const buf = await readFile(full);
    if (range && mime.startsWith("video/")) {
      const m = /bytes=(\d*)-(\d*)/.exec(range);
      const start = m?.[1] ? Number(m[1]) : 0;
      const end = m?.[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
      return new Response(buf.subarray(start, end + 1), {
        status: 206,
        headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${st.size}`, "Content-Length": String(end - start + 1) },
      });
    }
    return new Response(buf, { headers: { ...headers, "Content-Length": String(st.size) } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
