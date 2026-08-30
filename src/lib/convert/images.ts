// Image conversion via the Canvas API / OffscreenCanvas.
// Handles PNG, JPEG, WebP, AVIF, BMP, GIF (first frame), SVG and HEIC.

import type { ConvertResult, FormatId, ProgressCb } from "../types";
import { buildOutputName, getExtension } from "../routes";

const MIME: Record<string, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
};

/** Decode any supported image input into an ImageBitmap (shared with pdf.ts). */
export async function decodeToBitmap(file: File, from: FormatId): Promise<ImageBitmap> {
  if (from === "heic") {
    // heic2any decodes HEIC/HEIF → a regular raster blob we can re-decode.
    const heic2any = (await import("heic2any")).default;
    const out = (await heic2any({
      blob: file,
      toType: "image/png",
      quality: 0.9,
    })) as Blob | Blob[];
    const blob = Array.isArray(out) ? out[0] : out;
    return createImageBitmap(blob);
  }

  if (from === "svg") {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadHtmlImage(url);
      // createImageBitmap from an <img> gives a bitmap at intrinsic size.
      return await createImageBitmap(img);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // Most raster formats decode natively. For exotic formats the browser can't
  // decode (e.g. TIFF), fall back to ffmpeg to transcode a single frame to PNG
  // first, then decode that.
  try {
    return await createImageBitmap(file);
  } catch {
    const png = await transcodeImageViaFFmpeg(file, from);
    return createImageBitmap(png);
  }
}

/**
 * Decode-resistant image fallback: ask ffmpeg to emit a single PNG frame from
 * any input it understands (TIFF, multi-page TIFF first frame, exotic codecs).
 */
async function transcodeImageViaFFmpeg(file: File, from: FormatId): Promise<Blob> {
  const { getFFmpeg, readBytes, runFFmpeg, isMobile, terminateFFmpeg } =
    await import("./ffmpeg");
  const ffmpeg = await getFFmpeg();
  const inName = `in.${getExtension(from)}`;
  const outName = "out.png";
  await ffmpeg.writeFile(inName, await readBytes(file));
  try {
    await runFFmpeg(ffmpeg, ["-i", inName, "-frames:v", "1", "-y", outName]);
    const data = (await ffmpeg.readFile(outName)) as Uint8Array;
    return new Blob([data as BlobPart], { type: "image/png" });
  } finally {
    try { await ffmpeg.deleteFile(inName); } catch { /* */ }
    try { await ffmpeg.deleteFile(outName); } catch { /* */ }
    if (isMobile()) terminateFFmpeg();
  }
}

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image"));
    img.src = url;
  });
}

interface CanvasLike {
  width: number;
  height: number;
  getContext: (ctx: "2d") => CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
}

function makeCanvas(w: number, h: number): CanvasLike {
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(w, h) as unknown as CanvasLike;
  }
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c as unknown as CanvasLike;
}

async function canvasToBlob(
  canvas: CanvasLike,
  type: string,
  quality?: number
): Promise<Blob | null> {
  if (canvas instanceof OffscreenCanvas) {
    return canvas.convertToBlob({ type, quality });
  }
  const c = canvas as unknown as HTMLCanvasElement;
  return new Promise((resolve) => c.toBlob((b) => resolve(b), type, quality));
}

export async function convertImage(
  file: File,
  from: FormatId,
  to: FormatId,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  onProgress?.(0.05);
  const bitmap = await decodeToBitmap(file, from);

  // SVG: rasterise at 2x for crisp output.
  const scale = from === "svg" ? 2 : 1;
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  // JPEG has no alpha - paint white background first.
  if (to === "jpeg") {
    (ctx as CanvasRenderingContext2D).fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }

  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  onProgress?.(0.7);

  const targetMime = MIME[to];
  if (!targetMime) throw new Error(`Unsupported image target: ${to}`);

  const quality = to === "jpeg" || to === "webp" ? 0.92 : undefined;
  let blob = await canvasToBlob(canvas, targetMime, quality);

  // AVIF/WebP encoding isn't supported everywhere - fall back gracefully.
  if (!blob && to === "avif") {
    blob = await canvasToBlob(canvas, "image/webp", 0.92);
    if (blob) {
      return {
        blob,
        filename: buildOutputName(file.name, "webp"),
        mime: "image/webp",
      };
    }
  }
  if (!blob) throw new Error(`Browser cannot encode ${to.toUpperCase()}`);

  onProgress?.(1);
  return {
    blob,
    filename: buildOutputName(file.name, getExtension(to)),
    mime: targetMime,
  };
}
