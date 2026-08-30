import type {
  DetectedFormat,
  FormatCategory,
  FormatId,
  OutputTarget,
} from "./types";

// ---------------------------------------------------------------------------
// Format registry
// ---------------------------------------------------------------------------

interface FormatMeta {
  label: string;
  category: FormatCategory;
  extensions: string[];
  mimes: string[];
}

const FORMATS: Record<FormatId, FormatMeta> = {
  // ---- images ----
  png: { label: "PNG", category: "image", extensions: ["png"], mimes: ["image/png"] },
  jpeg: { label: "JPEG", category: "image", extensions: ["jpg", "jpeg"], mimes: ["image/jpeg"] },
  webp: { label: "WebP", category: "image", extensions: ["webp"], mimes: ["image/webp"] },
  avif: { label: "AVIF", category: "image", extensions: ["avif", "heif"], mimes: ["image/avif"] },
  heic: { label: "HEIC", category: "image", extensions: ["heic", "heif"], mimes: ["image/heic", "image/heif"] },
  gif: { label: "GIF", category: "image", extensions: ["gif"], mimes: ["image/gif"] },
  bmp: { label: "BMP", category: "image", extensions: ["bmp", "dib"], mimes: ["image/bmp", "image/x-ms-bmp"] },
  svg: { label: "SVG", category: "image", extensions: ["svg"], mimes: ["image/svg+xml"] },
  tiff: { label: "TIFF", category: "image", extensions: ["tif", "tiff"], mimes: ["image/tiff", "image/tiff-fx"] },
  ico: { label: "ICO", category: "image", extensions: ["ico"], mimes: ["image/x-icon", "image/vnd.microsoft.icon"] },

  // ---- video ----
  mp4: { label: "MP4", category: "video", extensions: ["mp4", "m4v"], mimes: ["video/mp4"] },
  webm: { label: "WebM", category: "video", extensions: ["webm"], mimes: ["video/webm"] },
  mov: { label: "MOV", category: "video", extensions: ["mov", "qt"], mimes: ["video/quicktime"] },
  mkv: { label: "MKV", category: "video", extensions: ["mkv"], mimes: ["video/x-matroska"] },
  avi: { label: "AVI", category: "video", extensions: ["avi"], mimes: ["video/x-msvideo", "video/avi"] },
  flv: { label: "FLV", category: "video", extensions: ["flv"], mimes: ["video/x-flv"] },
  "3gp": { label: "3GP", category: "video", extensions: ["3gp", "3g2"], mimes: ["video/3gpp", "video/3gpp2"] },
  wmv: { label: "WMV", category: "video", extensions: ["wmv", "asf"], mimes: ["video/x-ms-wmv", "video/x-ms-asf"] },
  mpeg: { label: "MPEG", category: "video", extensions: ["mpeg", "mpg", "mpe", "vob"], mimes: ["video/mpeg"] },
  ts: { label: "TS", category: "video", extensions: ["ts", "m2ts", "mts"], mimes: ["video/mp2t"] },
  ogv: { label: "OGV", category: "video", extensions: ["ogv"], mimes: ["video/ogg"] },

  // ---- audio ----
  mp3: { label: "MP3", category: "audio", extensions: ["mp3"], mimes: ["audio/mpeg", "audio/mp3"] },
  wav: { label: "WAV", category: "audio", extensions: ["wav", "wave"], mimes: ["audio/wav", "audio/x-wav", "audio/wave"] },
  ogg: { label: "OGG", category: "audio", extensions: ["ogg", "oga"], mimes: ["audio/ogg", "application/ogg"] },
  flac: { label: "FLAC", category: "audio", extensions: ["flac"], mimes: ["audio/flac", "audio/x-flac"] },
  m4a: { label: "M4A", category: "audio", extensions: ["m4a"], mimes: ["audio/mp4", "audio/x-m4a"] },
  aac: { label: "AAC", category: "audio", extensions: ["aac"], mimes: ["audio/aac", "audio/aacp"] },
  opus: { label: "OPUS", category: "audio", extensions: ["opus"], mimes: ["audio/opus"] },
  aiff: { label: "AIFF", category: "audio", extensions: ["aiff", "aif", "aifc"], mimes: ["audio/aiff", "audio/x-aiff"] },
  wma: { label: "WMA", category: "audio", extensions: ["wma"], mimes: ["audio/x-ms-wma"] },
  amr: { label: "AMR", category: "audio", extensions: ["amr"], mimes: ["audio/amr"] },
  alac: { label: "ALAC", category: "audio", extensions: ["alac"], mimes: ["audio/mp4", "audio/x-m4a"] },

  // ---- documents ----
  pdf: { label: "PDF", category: "document", extensions: ["pdf"], mimes: ["application/pdf"] },
  txt: { label: "TXT", category: "document", extensions: ["txt", "text"], mimes: ["text/plain"] },
  md: { label: "Markdown", category: "document", extensions: ["md", "markdown", "mdown"], mimes: ["text/markdown"] },

  // ---- 3d models ----
  obj: { label: "OBJ", category: "3d", extensions: ["obj"], mimes: ["model/obj", "text/plain"] },
  stl: { label: "STL", category: "3d", extensions: ["stl"], mimes: ["model/stl", "application/sla", "application/vnd.ms-pki.stl", "application/octet-stream"] },
  ply: { label: "PLY", category: "3d", extensions: ["ply"], mimes: ["model/ply", "application/octet-stream"] },
  gltf: { label: "glTF", category: "3d", extensions: ["gltf"], mimes: ["model/gltf+json", "application/json"] },
  glb: { label: "GLB", category: "3d", extensions: ["glb"], mimes: ["model/gltf-binary", "application/octet-stream"] },
  dae: { label: "Collada", category: "3d", extensions: ["dae"], mimes: ["model/vnd.collada+xml", "application/xml"] },
  fbx: { label: "FBX", category: "3d", extensions: ["fbx"], mimes: ["application/octet-stream"] },
  "3mf": { label: "3MF", category: "3d", extensions: ["3mf"], mimes: ["model/3mf", "application/vnd.ms-package.3dmanufacturing-3dmodel+xml"] },
};

// ---------------------------------------------------------------------------
// Conversion matrix - input format -> available output targets.
// Engines: canvas (images), ffmpeg (video + animated gif + audio ogg/flac),
//          audio (mp3/wav via Web Audio + lamejs), pdf (pdf-lib + pdfjs).
// ---------------------------------------------------------------------------

const c = (id: FormatId): OutputTarget => ({ id, label: FORMATS[id].label, engine: "canvas" });
const f = (id: FormatId): OutputTarget => ({ id, label: FORMATS[id].label, engine: "ffmpeg" });
const a = (id: FormatId): OutputTarget => ({ id, label: FORMATS[id].label, engine: "audio" });
const p = (id: FormatId): OutputTarget => ({ id, label: FORMATS[id].label, engine: "pdf" });
const t = (id: FormatId): OutputTarget => ({ id, label: FORMATS[id].label, engine: "three" });

const MATRIX: Partial<Record<FormatId, OutputTarget[]>> = {
  // ---- images ----
  png: [c("jpeg"), c("webp"), c("avif"), p("pdf")],
  jpeg: [c("png"), c("webp"), c("avif"), p("pdf")],
  webp: [c("png"), c("jpeg"), c("avif"), p("pdf")],
  avif: [c("png"), c("jpeg"), c("webp"), p("pdf")],
  heic: [c("jpeg"), c("png"), c("webp")],
  bmp: [c("png"), c("jpeg"), c("webp"), p("pdf")],
  svg: [c("png"), c("jpeg"), p("pdf")],
  tiff: [c("png"), c("jpeg"), c("webp"), p("pdf")],
  ico: [c("png"), c("jpeg"), c("webp"), p("pdf")],
  // GIF: static targets via canvas; animated targets via ffmpeg (trims to video
  // when the file is animated, kept when single-frame).
  gif: [c("png"), c("jpeg"), c("webp"), f("mp4"), f("webm")],

  // ---- video (any -> MP4 / WebM / GIF / MP3 / WAV) ----
  mp4: [f("webm"), f("gif"), a("mp3"), a("wav")],
  webm: [f("mp4"), f("gif"), a("mp3"), a("wav")],
  mov: [f("mp4"), f("webm"), f("gif"), a("mp3"), a("wav")],
  mkv: [f("mp4"), f("webm"), f("gif"), a("mp3"), a("wav")],
  avi: [f("mp4"), f("webm"), f("gif"), a("mp3"), a("wav")],
  flv: [f("mp4"), f("webm"), f("gif"), a("mp3"), a("wav")],
  "3gp": [f("mp4"), f("webm"), f("gif"), a("mp3"), a("wav")],
  wmv: [f("mp4"), f("webm"), f("gif"), a("mp3"), a("wav")],
  mpeg: [f("mp4"), f("webm"), f("gif"), a("mp3"), a("wav")],
  ts: [f("mp4"), f("webm"), f("gif"), a("mp3"), a("wav")],
  ogv: [f("mp4"), f("webm"), f("gif"), a("mp3"), a("wav")],

  // ---- audio (any -> MP3 / WAV / OGG / FLAC, minus self) ----
  mp3: [a("wav"), f("ogg"), f("flac")],
  wav: [a("mp3"), f("ogg"), f("flac")],
  ogg: [a("mp3"), a("wav"), f("flac")],
  flac: [a("mp3"), a("wav"), f("ogg")],
  m4a: [a("mp3"), a("wav"), f("ogg"), f("flac")],
  aac: [a("mp3"), a("wav"), f("ogg"), f("flac")],
  opus: [a("mp3"), a("wav"), f("ogg"), f("flac")],
  aiff: [a("mp3"), a("wav"), f("ogg"), f("flac")],
  wma: [a("mp3"), a("wav"), f("ogg"), f("flac")],
  amr: [a("mp3"), a("wav"), f("ogg"), f("flac")],
  alac: [a("mp3"), a("wav"), f("ogg"), f("flac")],

  // ---- documents ----
  pdf: [c("png"), c("jpeg")],
  txt: [p("pdf")],
  md: [p("pdf")],

  // ---- 3d models (mesh geometry: load -> export) ----
  obj: [t("glb"), t("stl"), t("ply")],
  stl: [t("glb"), t("obj"), t("ply")],
  ply: [t("glb"), t("obj"), t("stl")],
  gltf: [t("glb"), t("obj"), t("stl"), t("ply")],
  glb: [t("obj"), t("stl"), t("ply")],
  dae: [t("glb"), t("obj"), t("stl"), t("ply")],
  fbx: [t("glb"), t("obj"), t("stl"), t("ply")],
  "3mf": [t("glb"), t("obj"), t("stl"), t("ply")],
};

// ---------------------------------------------------------------------------
// Public helpers
// ---------------------------------------------------------------------------

export function getFormatMeta(id: FormatId): FormatMeta {
  return FORMATS[id];
}

export function getExtension(id: FormatId): string {
  return FORMATS[id].extensions[0];
}

/** Map a file extension (without dot) to a FormatId, if recognised. */
export function formatFromExtension(ext: string): FormatId | null {
  const e = ext.toLowerCase().replace(/^\./, "");
  for (const id of Object.keys(FORMATS) as FormatId[]) {
    if (FORMATS[id].extensions.includes(e)) return id;
  }
  return null;
}

/** Map a MIME type to a FormatId, if recognised. */
export function formatFromMime(mime: string): FormatId | null {
  const m = mime.toLowerCase().split(";")[0].trim();
  if (!m || m === "application/octet-stream") return null;
  for (const id of Object.keys(FORMATS) as FormatId[]) {
    if (FORMATS[id].mimes.includes(m)) return id;
  }
  return null;
}

export function getOutputs(input: FormatId, animated?: boolean): OutputTarget[] {
  const list = MATRIX[input] ?? [];
  // Trim animated-video options off single-frame GIFs.
  if (input === "gif" && animated === false) {
    return list.filter((t) => t.engine !== "ffmpeg");
  }
  return list;
}

// ---------------------------------------------------------------------------
// Animated GIF detection - counts frames in the file via a minimal parser.
// ---------------------------------------------------------------------------

function skipSubBlocks(buf: Uint8Array, p: number): number {
  while (p < buf.length) {
    const size = buf[p];
    p += 1;
    if (size === 0) break;
    p += size;
    if (p > buf.length) return buf.length;
  }
  return p;
}

export function countGifFrames(buf: Uint8Array): number {
  if (buf.length < 13) return 0;
  if (buf[0] !== 0x47 || buf[1] !== 0x49 || buf[2] !== 0x46) return 0; // "GIF"
  const packed = buf[10];
  const gctFlag = (packed & 0x80) !== 0;
  const gctSize = packed & 0x07;
  let p = 13;
  if (gctFlag) p += 3 * (2 << gctSize);

  let frames = 0;
  let guard = 0;
  while (p < buf.length && guard < 1_000_000) {
    guard++;
    const b = buf[p];
    if (b === 0x3b) break; // trailer
    if (b === 0x21) {
      // extension introducer + label
      p += 2;
      p = skipSubBlocks(buf, p);
    } else if (b === 0x2c) {
      frames++;
      if (p + 9 >= buf.length) break;
      const imgPacked = buf[p + 9];
      const lctFlag = (imgPacked & 0x80) !== 0;
      const lctSize = imgPacked & 0x07;
      p += 10; // separator(1) + 8 fields + packed(1)
      if (lctFlag) p += 3 * (2 << lctSize);
      p += 1; // LZW min code size
      p = skipSubBlocks(buf, p);
    } else {
      break;
    }
  }
  return frames;
}

/**
 * Detect the format of a file from its name + MIME type. For GIFs, also
 * determines whether the file is animated by parsing its bytes.
 */
export async function detectFormat(file: File): Promise<DetectedFormat | null> {
  const dot = file.name.lastIndexOf(".");
  const ext = dot >= 0 ? file.name.slice(dot + 1) : "";
  let id = formatFromExtension(ext);
  if (!id) id = formatFromMime(file.type);

  if (!id) return null;

  const meta = FORMATS[id];
  const detected: DetectedFormat = {
    id,
    category: meta.category,
    label: meta.label,
  };

  if (id === "gif") {
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      detected.animated = countGifFrames(buf) > 1;
    } catch {
      detected.animated = true; // assume animated → offer video options
    }
  }

  return detected;
}

/** Human-readable byte size, e.g. "1.4 MB". */
export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, i);
  return `${val >= 100 || i === 0 ? Math.round(val) : val.toFixed(1)} ${units[i]}`;
}

/** Build a sensible output filename from the original name + target extension. */
export function buildOutputName(original: string, targetExt: string): string {
  const dot = original.lastIndexOf(".");
  const base = dot > 0 ? original.slice(0, dot) : original;
  return `${base}.${targetExt}`;
}
