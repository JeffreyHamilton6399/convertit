// Video / animated-media conversion via ffmpeg.wasm.
// Handles container remuxing (MP4<->WebM), MOV/MKV, animated GIF -> video,
// video -> GIF, and audio extraction (MP3 / WAV).

import type { ConvertResult, FormatId, ProgressCb } from "../types";
import { buildOutputName, getExtension } from "../routes";
import {
  getFFmpeg,
  isMobile,
  readBytes,
  runFFmpeg,
  setProgressHandler,
  terminateFFmpeg,
} from "./ffmpeg";

const TARGET_MIME: Record<string, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
  gif: "image/gif",
  mp3: "audio/mpeg",
  wav: "audio/wav",
};

/** Build ffmpeg args for a (from -> to) conversion. */
function buildArgs(
  inputName: string,
  outputName: string,
  from: FormatId,
  to: FormatId
): string[] {
  const common: string[] = ["-i", inputName];

  switch (to) {
    case "webm":
      return [
        ...common,
        "-c:v", "libvpx",
        "-b:v", "1M",
        "-deadline", "realtime",
        "-c:a", "libopus",
        "-b:a", "128k",
        outputName,
      ];
    case "mp4":
      return [
        ...common,
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-crf", "23",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "128k",
        "-movflags", "+faststart",
        outputName,
      ];
    case "gif":
      return [
        ...common,
        "-vf", "fps=10,scale=480:-1:flags=lanczos",
        outputName,
      ];
    case "mp3":
      return [
        ...common,
        "-vn",
        "-acodec", "libmp3lame",
        "-b:a", "192k",
        outputName,
      ];
    case "wav":
      return [...common, "-vn", "-acodec", "pcm_s16le", outputName];
    default:
      // Animated GIF -> video path
      if (from === "gif" && (to === "mp4" || to === "webm")) {
        if (to === "mp4") {
          return [
            ...common,
            "-vf", "scale=480:-1:flags=lanczos,format=yuv420p",
            "-c:v", "libx264",
            "-preset", "ultrafast",
            "-movflags", "+faststart",
            outputName,
          ];
        }
        return [
          ...common,
          "-c:v", "libvpx",
          "-b:v", "1M",
          "-an",
          outputName,
        ];
      }
      throw new Error(`Unsupported video target: ${to}`);
  }
}

export async function convertVideo(
  file: File,
  from: FormatId,
  to: FormatId,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  onProgress?.(0.05);

  setProgressHandler((p) => onProgress?.(Math.max(0.05, Math.min(0.98, p))));

  const ffmpeg = await getFFmpeg();

  const inputExt = from === "gif" ? "gif" : getExtension(from);
  const inputName = `in.${inputExt}`;
  const outputName = `out.${getExtension(to)}`;

  await ffmpeg.writeFile(inputName, await readBytes(file));

  try {
    const args = buildArgs(inputName, outputName, from, to);
    await runFFmpeg(ffmpeg, args);
  } catch (err) {
    setProgressHandler(null);
    throw err;
  }

  const data = (await ffmpeg.readFile(outputName)) as Uint8Array;
  const blob = new Blob([data], { type: TARGET_MIME[to] });

  // Cleanup virtual FS.
  try { await ffmpeg.deleteFile(inputName); } catch { /* */ }
  try { await ffmpeg.deleteFile(outputName); } catch { /* */ }

  setProgressHandler(null);
  onProgress?.(1);

  // Mobile: release the wasm memory after heavy work.
  if (isMobile()) terminateFFmpeg();

  return {
    blob,
    filename: buildOutputName(file.name, getExtension(to)),
    mime: TARGET_MIME[to],
  };
}
