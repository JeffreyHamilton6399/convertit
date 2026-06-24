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
    const ctx = canvas.getContext("2d");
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
    blob: new Blob([bytes], { type: "application/pdf" }),
    filename: `${base}.pdf`,
    mime: "application/pdf",
  };
}
