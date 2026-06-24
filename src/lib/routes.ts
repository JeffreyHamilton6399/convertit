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
  png: { label: "PNG", category: "image", extensions: ["png"], mimes: ["image/png"] },
  jpeg: { label: "JPEG", category: "image", extensions: ["jpg", "jpeg"], mimes: ["image/jpeg"] },
  webp: { label: "WebP", category: "image", extensions: ["webp"], mimes: ["image/webp"] },
  avif: { label: "AVIF", category: "image", extensions: ["avif", "heif"], mimes: ["image/avif"] },
  heic: { label: "HEIC", category: "image", extensions: ["heic", "heif"], mimes: ["image/heic", "image/heif"] },
  gif: { label: "GIF", category: "image", extensions: ["gif"], mimes: ["image/gif"] },
  bmp: { label: "BMP", category: "image", extensions: ["bmp", "dib"], mimes: ["image/bmp", "image/x-ms-bmp"] },
  svg: { label: "SVG", category: "image", extensions: ["svg"], mimes: ["image/svg+xml"] },

  mp4: { label: "MP4", category: "video", extensions: ["mp4", "m4v"], mimes: ["video/mp4"] },
  webm: { label: "WebM", category: "video", extensions: ["webm"], mimes: ["video/webm"] },
  mov: { label: "MOV", category: "video", extensions: ["mov", "qt"], mimes: ["video/quicktime"] },
  mkv: { label: "MKV", category: "video", extensions: ["mkv"], mimes: ["video/x-matroska"] },

  mp3: { label: "MP3", category: "audio", extensions: ["mp3"], mimes: ["audio/mpeg", "audio/mp3"] },
  wav: { label: "WAV", category: "audio", extensions: ["wav", "wave"], mimes: ["audio/wav", "audio/x-wav", "audio/wave"] },
  ogg: { label: "OGG", category: "audio", extensions: ["ogg", "oga"], mimes: ["audio/ogg", "application/ogg"] },
  flac: { label: "FLAC", category: "audio", extensions: ["flac"], mimes: ["audio/flac", "audio/x-flac"] },
  m4a: { label: "M4A", category: "audio", extensions: ["m4a", "aac"], mimes: ["audio/mp4", "audio/x-m4a", "audio/aac"] },

  pdf: { label: "PDF", category: "document", extensions: ["pdf"], mimes: ["application/pdf"] },
};

// ---------------------------------------------------------------------------
// Conversion matrix — input format -> available output targets.
// ---------------------------------------------------------------------------

const img = (id: FormatId, label: string, engine: "canvas" | "ffmpeg" = "canvas"): OutputTarget => ({
  id,
  label,
  engine,
});

const MATRIX: Partial<Record<FormatId, OutputTarget[]>> = {
  png: [img("jpeg", "JPEG"), img("webp", "WebP"), img("avif", "AVIF"), img("pdf", "PDF")],
  jpeg: [img("png", "PNG"), img("webp", "WebP"), img("avif", "AVIF"), img("pdf", "PDF")],
  webp: [img("png", "PNG"), img("jpeg", "JPEG"), img("avif", "AVIF"), img("pdf", "PDF")],
  avif: [img("png", "PNG"), img("jpeg", "JPEG"), img("webp", "WebP")],
  heic: [img("jpeg", "JPEG"), img("png", "PNG"), img("webp", "WebP")],
  bmp: [img("png", "PNG"), img("jpeg", "JPEG"), img("webp", "WebP"), img("pdf", "PDF")],
  // GIF: static targets via canvas (first frame) + animated targets via ffmpeg.
  // Detection trims the video options when the GIF is a single frame.
  gif: [
    img("png", "PNG"),
    img("jpeg", "JPEG"),
    img("webp", "WebP"),
    img("mp4", "MP4", "ffmpeg"),
    img("webm", "WebM", "ffmpeg"),
  ],
  svg: [img("png", "PNG"), img("jpeg", "JPEG"), img("pdf", "PDF")],

  mp4: [
    img("webm", "WebM", "ffmpeg"),
    img("gif", "GIF", "ffmpeg"),
    img("mp3", "MP3", "ffmpeg"),
    img("wav", "WAV", "ffmpeg"),
  ],
  webm: [
    img("mp4", "MP4", "ffmpeg"),
    img("gif", "GIF", "ffmpeg"),
    img("mp3", "MP3", "ffmpeg"),
    img("wav", "WAV", "ffmpeg"),
  ],
  mov: [
    img("mp4", "MP4", "ffmpeg"),
    img("webm", "WebM", "ffmpeg"),
    img("mp3", "MP3", "ffmpeg"),
    img("wav", "WAV", "ffmpeg"),
  ],
  mkv: [
    img("mp4", "MP4", "ffmpeg"),
    img("webm", "WebM", "ffmpeg"),
    img("mp3", "MP3", "ffmpeg"),
    img("wav", "WAV", "ffmpeg"),
  ],

  mp3: [img("wav", "WAV", "audio"), img("ogg", "OGG", "ffmpeg")],
  wav: [img("mp3", "MP3", "audio"), img("ogg", "OGG", "ffmpeg")],
  flac: [img("mp3", "MP3", "audio"), img("wav", "WAV", "audio"), img("ogg", "OGG", "ffmpeg")],
  ogg: [img("mp3", "MP3", "audio"), img("wav", "WAV", "audio")],
  m4a: [img("mp3", "MP3", "audio"), img("wav", "WAV", "audio")],

  pdf: [img("png", "PNG", "pdf"), img("jpeg", "JPEG", "pdf")],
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
// Animated GIF detection — counts frames in the file via a minimal parser.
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
