// Audio conversion via the Web Audio API + lamejs.
// MP3 is encoded with lamejs, WAV via raw PCM. OGG is routed to ffmpeg.
// Inputs the browser cannot decode natively (FLAC, OGG, some M4A) are first
// transcoded to a WAV scratch file by ffmpeg, then re-decoded here.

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

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!sharedCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === "suspended") void sharedCtx.resume();
  return sharedCtx;
}

async function decodeAudio(file: File): Promise<AudioBuffer> {
  const ctx = getAudioContext();
  try {
    const buf = await file.arrayBuffer();
    return await ctx.decodeAudioData(buf.slice(0));
  } catch {
    // Browser can't decode this codec - transcode to WAV via ffmpeg first.
    return decodeViaFFmpeg(file);
  }
}

async function decodeViaFFmpeg(file: File): Promise<AudioBuffer> {
  const ffmpeg = await getFFmpeg();
  const inputName = "in." + (file.name.split(".").pop() || "bin");
  const scratchName = "scratch.wav";
  await ffmpeg.writeFile(inputName, await readBytes(file));
  try {
    await runFFmpeg(ffmpeg, [
      "-i", inputName,
      "-vn",
      "-acodec", "pcm_s16le",
      "-ar", "44100",
      "-ac", "2",
      scratchName,
    ]);
    const data = await ffmpeg.readFile(scratchName);
    const bytes = data as Uint8Array;
    const ctx = getAudioContext();
    const ab = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    return await ctx.decodeAudioData(ab);
  } finally {
    try { await ffmpeg.deleteFile(inputName); } catch { /* */ }
    try { await ffmpeg.deleteFile(scratchName); } catch { /* */ }
  }
}

function floatTo16BitPCM(view: DataView, offset: number, input: Float32Array): number {
  for (let i = 0; i < input.length; i++, offset += 2) {
    let s = Math.max(-1, Math.min(1, input[i]));
    s = s < 0 ? s * 0x8000 : s * 0x7fff;
    view.setInt16(offset, s | 0, true);
  }
  return offset;
}

function writeString(view: DataView, offset: number, str: string): number {
  for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  return offset + str.length;
}

function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numCh = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numCh * 2 + 44;
  const arr = new ArrayBuffer(length);
  const view = new DataView(arr);

  let o = 0;
  o = writeString(view, o, "RIFF");
  view.setUint32(o, length - 8, true); o += 4;
  o = writeString(view, o, "WAVE");
  o = writeString(view, o, "fmt ");
  view.setUint32(o, 16, true); o += 4;
  view.setUint16(o, 1, true); o += 2;
  view.setUint16(o, numCh, true); o += 2;
  view.setUint32(o, sampleRate, true); o += 4;
  view.setUint32(o, sampleRate * numCh * 2, true); o += 4;
  view.setUint16(o, numCh * 2, true); o += 2;
  view.setUint16(o, 16, true); o += 2;
  o = writeString(view, o, "data");
  view.setUint32(o, length - 44, true); o += 4;

  const channels: Float32Array[] = [];
  for (let c = 0; c < numCh; c++) channels.push(buffer.getChannelData(c));

  // Interleave
  const interleaved = new Float32Array(buffer.length * numCh);
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < numCh; c++) interleaved[i * numCh + c] = channels[c][i];
  }
  floatTo16BitPCM(view, o, interleaved);

  return new Blob([arr], { type: "audio/wav" });
}

async function audioBufferToMp3(
  buffer: AudioBuffer,
  kbps: number,
  onProgress?: ProgressCb
): Promise<Blob> {
  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const numCh = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const encoder = new Mp3Encoder(numCh, sampleRate, kbps);

  const left = floatToInt16(buffer.getChannelData(0));
  const right = numCh > 1 ? floatToInt16(buffer.getChannelData(1)) : null;

  const block = 1152;
  const chunks: Uint8Array[] = [];
  const total = left.length;
  for (let i = 0; i < total; i += block) {
    const l = left.subarray(i, i + block);
    const r = right ? right.subarray(i, i + block) : null;
    const out = r ? encoder.encodeBuffer(l, r) : encoder.encodeBuffer(l);
    if (out.length > 0) chunks.push(new Uint8Array(out));
    if (onProgress && i % (block * 64) === 0) {
      onProgress(0.3 + 0.6 * (i / total));
    }
  }
  const end = encoder.flush();
  if (end.length > 0) chunks.push(new Uint8Array(end));

  return new Blob(chunks as BlobPart[], { type: "audio/mpeg" });
}

function floatToInt16(input: Float32Array): Int16Array {
  const out = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    let s = Math.max(-1, Math.min(1, input[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

export async function convertAudio(
  file: File,
  from: FormatId,
  to: FormatId,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  onProgress?.(0.1);
  const buffer = await decodeAudio(file);
  onProgress?.(0.3);

  let blob: Blob;
  let mime: string;
  let ext: string;

  if (to === "wav") {
    blob = audioBufferToWav(buffer);
    mime = "audio/wav";
    ext = "wav";
  } else if (to === "mp3") {
    blob = await audioBufferToMp3(buffer, 192, onProgress);
    mime = "audio/mpeg";
    ext = "mp3";
  } else {
    throw new Error(`Unsupported audio target: ${to}`);
  }

  onProgress?.(1);

  // Free ffmpeg memory on mobile after heavy work.
  if (isMobile()) terminateFFmpeg();

  return {
    blob,
    filename: buildOutputName(file.name, ext),
    mime,
  };
}

const FFMPEG_AUDIO_MIME: Record<string, string> = {
  ogg: "audio/ogg",
  flac: "audio/flac",
};

/**
 * Encode an audio file to OGG (Vorbis) or FLAC directly via ffmpeg. This avoids
 * the Web Audio decode round-trip and works for any input container ffmpeg
 * understands (AAC, OPUS, AIFF, WMA, AMR, ALAC, ...).
 */
export async function convertAudioViaFFmpeg(
  file: File,
  from: FormatId,
  to: FormatId,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  if (to !== "ogg" && to !== "flac") {
    throw new Error(`Unsupported ffmpeg audio target: ${to}`);
  }

  onProgress?.(0.05);
  setProgressHandler((p) => onProgress?.(Math.max(0.05, Math.min(0.98, p))));

  const ffmpeg = await getFFmpeg();
  const inputName = `in.${getExtension(from)}`;
  const outputName = `out.${getExtension(to)}`;

  await ffmpeg.writeFile(inputName, await readBytes(file));

  try {
    const args: string[] = ["-i", inputName, "-vn"];
    if (to === "ogg") {
      args.push("-c:a", "libvorbis", "-q:a", "4");
    } else {
      args.push("-c:a", "flac");
    }
    args.push(outputName);
    await runFFmpeg(ffmpeg, args);

    const data = (await ffmpeg.readFile(outputName)) as Uint8Array;
    const blob = new Blob([data as BlobPart], { type: FFMPEG_AUDIO_MIME[to] });

    onProgress?.(1);
    return {
      blob,
      filename: buildOutputName(file.name, getExtension(to)),
      mime: FFMPEG_AUDIO_MIME[to],
    };
  } catch (err) {
    setProgressHandler(null);
    throw err;
  } finally {
    try { await ffmpeg.deleteFile(inputName); } catch { /* */ }
    try { await ffmpeg.deleteFile(outputName); } catch { /* */ }
    setProgressHandler(null);
    if (isMobile()) terminateFFmpeg();
  }
}
