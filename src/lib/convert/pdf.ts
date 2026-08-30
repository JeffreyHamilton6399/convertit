// PDF conversion.
//  - PDF -> PNG/JPEG: render every page via pdfjs, stack into one image.
//  - Image -> PDF: decode to a bitmap, rasterise to PNG, embed with pdf-lib.
//  - Images -> PDF (batch): same, one page per image.

import type { ConvertResult, FormatId, ProgressCb } from "../types";
import { buildOutputName, getExtension } from "../routes";
import { decodeToBitmap } from "./images";

// --------------------------------------------------------------------------
// pdfjs worker bootstrap (lazy, client-side only)
// --------------------------------------------------------------------------

let pdfjsReady: Promise<typeof import("pdfjs-dist")> | null = null;

async function getPdfjs() {
  if (!pdfjsReady) {
    pdfjsReady = (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return pdfjs;
    })();
  }
  return pdfjsReady;
}

// --------------------------------------------------------------------------
// PDF -> image (stack all pages vertically into a single raster)
// --------------------------------------------------------------------------

function makeHtmlCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Canvas encode failed"))),
      type,
      quality
    );
  });
}

const PDF_IMAGE_MIME: Record<string, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
};

export async function pdfToImage(
  file: File,
  to: FormatId,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  if (to !== "png" && to !== "jpeg") {
    throw new Error(`Unsupported PDF target: ${to}`);
  }
  onProgress?.(0.05);

  const pdfjs = await getPdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const numPages = pdf.numPages;

  const scale = 2; // crisp render
  const pages: HTMLCanvasElement[] = [];
  let maxWidth = 0;
  let totalHeight = 0;

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = makeHtmlCanvas(viewport.width, viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");

    if (to === "jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    await page.render({ canvasContext: ctx, viewport, canvas } as never).promise;
    pages.push(canvas);
    maxWidth = Math.max(maxWidth, canvas.width);
    totalHeight += canvas.height;
    onProgress?.(0.1 + 0.7 * (i / numPages));
  }

  // Composite every page onto one tall canvas.
  const out = makeHtmlCanvas(maxWidth, totalHeight);
  const octx = out.getContext("2d");
  if (!octx) throw new Error("Canvas 2D context unavailable");
  if (to === "jpeg") {
    octx.fillStyle = "#ffffff";
    octx.fillRect(0, 0, out.width, out.height);
  }
  let y = 0;
  for (const c of pages) {
    const x = (maxWidth - c.width) / 2;
    octx.drawImage(c, x, y);
    y += c.height;
  }

  const mime = PDF_IMAGE_MIME[to];
  const quality = to === "jpeg" ? 0.92 : undefined;
  const blob = await canvasToBlob(out, mime, quality);
  onProgress?.(1);

  return {
    blob,
    filename: buildOutputName(file.name, getExtension(to)),
    mime,
  };
}

// --------------------------------------------------------------------------
// Image(s) -> PDF via pdf-lib
// --------------------------------------------------------------------------

export async function imageToPdf(
  file: File,
  from: FormatId,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  return imagesToPdf([{ file, from }], file.name, onProgress);
}

export async function imagesToPdf(
  items: { file: File; from: FormatId }[],
  outName: string,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  onProgress?.(0.05);
  const { PDFDocument } = await import("pdf-lib");
  const pdfDoc = await PDFDocument.create();

  for (let i = 0; i < items.length; i++) {
    const { file, from } = items[i];
    const bitmap = await decodeToBitmap(file, from);

    // Rasterise to PNG so pdf-lib can embed any input format uniformly.
    const canvas =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(bitmap.width, bitmap.height)
        : makeHtmlCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d") as Ctx2D | null;
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close?.();

    const pngBlob = await (canvas instanceof OffscreenCanvas
      ? canvas.convertToBlob({ type: "image/png" })
      : canvasToBlob(canvas as HTMLCanvasElement, "image/png"));
    const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

    const embedded = await pdfDoc.embedPng(pngBytes);
    const page = pdfDoc.addPage([embedded.width, embedded.height]);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: embedded.width,
      height: embedded.height,
    });

    onProgress?.(0.1 + 0.85 * ((i + 1) / items.length));
  }

  const bytes = await pdfDoc.save();
  onProgress?.(1);

  const base =
    items.length > 1
      ? (outName.replace(/\.[^.]+$/, "") || "converted")
      : items[0].file.name.replace(/\.[^.]+$/, "") || "converted";

  return {
    blob: new Blob([bytes as BlobPart], { type: "application/pdf" }),
    filename: `${base}.pdf`,
    mime: "application/pdf",
  };
}

// --------------------------------------------------------------------------
// Text / Markdown -> PDF
// --------------------------------------------------------------------------

/** Lightly strip common Markdown markers so the rendered text reads cleanly. */
function stripMarkdown(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^\s{0,3}#{1,6}\s*/, "") // headings
        .replace(/^\s{0,3}>\s?/, "") // blockquotes
        .replace(/^\s*[-*+]\s+/, "") // list bullets
        .replace(/^\s*\d+\.\s+/, "") // numbered lists
        .replace(/`{1,3}/g, "") // inline code fences
        .replace(/\*\*([^*]+)\*\*/g, "$1") // bold
        .replace(/\*([^*]+)\*/g, "$1") // italic
        .replace(/__([^_]+)__/g, "$1")
        .replace(/_([^_]+)_/g, "$1")
    )
    .join("\n");
}

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface TextPage {
  toPng(): Promise<Blob>;
}

/** A blank white page with a ready 2D context and a PNG exporter. */
function newTextPage(
  W: number,
  H: number,
  fontStr: string
): { page: TextPage; ctx: Ctx2D } {
  let canvas: OffscreenCanvas | HTMLCanvasElement;
  if (typeof OffscreenCanvas !== "undefined") {
    canvas = new OffscreenCanvas(W, H);
  } else {
    canvas = makeHtmlCanvas(W, H);
  }
  const ctx = canvas.getContext("2d") as Ctx2D;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#111111";
  ctx.font = fontStr;
  ctx.textBaseline = "top";

  const page: TextPage = {
    async toPng() {
      if (canvas instanceof OffscreenCanvas) {
        return canvas.convertToBlob({ type: "image/png" });
      }
      return canvasToBlob(canvas as HTMLCanvasElement, "image/png");
    },
  };
  return { page, ctx };
}

/**
 * Render a text document to a paginated PDF. Text is laid out on A4-ish pages
 * with word wrapping, then each page is embedded as PNG via pdf-lib.
 */
export async function textToPdf(
  file: File,
  from: FormatId,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  if (from !== "txt" && from !== "md") {
    throw new Error(`Unsupported text input: ${from}`);
  }

  const raw = await file.text();
  const content = from === "md" ? stripMarkdown(raw) : raw;
  onProgress?.(0.1);

  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();

  // Page geometry (~A4 at ~120dpi).
  const W = 1000;
  const H = 1414;
  const margin = 72;
  const fontSize = 16;
  const lineHeight = 24;
  const fontStr = `${fontSize}px sans-serif`;
  const maxWidth = W - margin * 2;

  // Measuring canvas (reused for width measurement).
  const measureCanvas = makeHtmlCanvas(W, H);
  const measureCtx = measureCanvas.getContext("2d")!;
  measureCtx.font = fontStr;

  // Word-wrap each source line to the page width.
  const wrapped: string[] = [];
  for (const line of content.split(/\r?\n/)) {
    if (line === "") {
      wrapped.push("");
      continue;
    }
    const tokens = line.split(/(\s+)/);
    let current = "";
    for (const tok of tokens) {
      const test = current + tok;
      if (measureCtx.measureText(test).width > maxWidth && current.trim()) {
        wrapped.push(current.replace(/\s+$/, ""));
        current = tok.replace(/^\s+/, "");
      } else {
        current = test;
      }
    }
    if (current) wrapped.push(current);
  }
  onProgress?.(0.3);

  // Paginate onto rendered pages.
  const pages: TextPage[] = [];
  let { page, ctx } = newTextPage(W, H, fontStr);
  let y = margin;

  for (const line of wrapped) {
    if (y + lineHeight > H - margin) {
      pages.push(page);
      ({ page, ctx } = newTextPage(W, H, fontStr));
      y = margin;
    }
    ctx.fillText(line, margin, y);
    y += lineHeight;
  }
  pages.push(page);
  onProgress?.(0.5);

  // Embed each page.
  for (let i = 0; i < pages.length; i++) {
    const png = await pages[i].toPng();
    const bytes = new Uint8Array(await png.arrayBuffer());
    const embedded = await doc.embedPng(bytes);
    const p = doc.addPage([W, H]);
    p.drawImage(embedded, { x: 0, y: 0, width: W, height: H });
    onProgress?.(0.5 + 0.45 * ((i + 1) / pages.length));
  }

  const out = await doc.save();
  onProgress?.(1);

  const base = file.name.replace(/\.[^.]+$/, "") || "document";
  return {
    blob: new Blob([out as BlobPart], { type: "application/pdf" }),
    filename: `${base}.pdf`,
    mime: "application/pdf",
  };
}
