// Shared types for ConvertIt conversion pipeline.
// Files never leave the browser - all conversion is client-side.

export type FormatCategory = "image" | "video" | "audio" | "document" | "3d";

/** Engine responsible for performing a conversion. */
export type Engine = "canvas" | "ffmpeg" | "audio" | "pdf" | "three";

export type FormatId =
  // images
  | "png"
  | "jpeg"
  | "webp"
  | "avif"
  | "heic"
  | "gif"
  | "bmp"
  | "svg"
  | "tiff"
  | "ico"
  // video
  | "mp4"
  | "webm"
  | "mov"
  | "mkv"
  | "avi"
  | "flv"
  | "3gp"
  | "wmv"
  | "mpeg"
  | "ts"
  | "ogv"
  // audio
  | "mp3"
  | "wav"
  | "ogg"
  | "flac"
  | "m4a"
  | "aac"
  | "opus"
  | "aiff"
  | "wma"
  | "amr"
  | "alac"
  // document
  | "pdf"
  | "txt"
  | "md"
  // 3d models
  | "obj"
  | "stl"
  | "ply"
  | "gltf"
  | "glb"
  | "dae"
  | "fbx"
  | "3mf";

export interface OutputTarget {
  id: FormatId;
  label: string;
  engine: Engine;
}

export interface DetectedFormat {
  id: FormatId;
  category: FormatCategory;
  label: string;
  /** For GIFs: true when the file has more than one frame. */
  animated?: boolean;
}

export type ProgressCb = (ratio: number) => void;

export interface ConvertResult {
  blob: Blob;
  /** Suggested output filename (extension applied). */
  filename: string;
  /** MIME type for the resulting blob, if known. */
  mime: string;
}

export type FileStatus =
  | "idle"
  | "converting"
  | "done"
  | "error"
  | "waiting";

export interface FileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  input: DetectedFormat;
  output: FormatId | null;
  status: FileStatus;
  progress: number;
  error?: string;
  result?: {
    blob: Blob;
    filename: string;
    size: number;
    mime: string;
  };
}
