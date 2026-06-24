// Lazy-loaded singleton wrapper around @ffmpeg/ffmpeg.
// The ffmpeg core (WASM) is fetched from a CDN at runtime and turned into a
// blob URL so it runs entirely client-side. Single-threaded core is used so
// no COOP/COEP headers are required.

import type { ProgressCb } from "../types";

const CORE_VERSION = "0.12.6";
const CORE_BASE = `https://cdn.jsdelivr.net/npm/@ffmpeg/core@${CORE_VERSION}/dist/umd`;

type AnyFFmpeg = any;

let instance: AnyFFmpeg | null = null;
let loadPromise: Promise<AnyFFmpeg> | null = null;
let warming = false;

// Per-conversion progress handler. Registered once at load time and swapped
// out for each job so we never accumulate listeners.
let activeProgress: ProgressCb | null = null;

/** True on small / touch devices — ffmpeg should not be pre-warmed there. */
export function isMobile(): boolean {
  if (typeof navigator === "undefined") return false;
  if (navigator.maxTouchPoints > 1 && window.innerWidth < 900) return true;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

/** Set the progress callback used by the next ffmpeg run. */
export function setProgressHandler(cb: ProgressCb | null): void {
  activeProgress = cb;
}

async function importFFmpeg() {
  const mod = await import("@ffmpeg/ffmpeg");
  const util = await import("@ffmpeg/util");
  return { mod, util };
}

/** Lazily load (and cache) the ffmpeg instance. Pre-warms on desktop. */
export async function getFFmpeg(): Promise<AnyFFmpeg> {
  if (instance) return instance;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const { mod, util } = await importFFmpeg();
    const ffmpeg = new mod.FFmpeg();

    ffmpeg.on("progress", ({ progress }: { progress: number }) => {
      if (activeProgress) {
        activeProgress(Math.max(0, Math.min(1, progress)));
      }
    });
    ffmpeg.on("log", () => {
      /* silence ffmpeg logs */
    });

    const coreURL = await util.toBlobURL(
      `${CORE_BASE}/ffmpeg-core.js`,
      "text/javascript"
    );
    const wasmURL = await util.toBlobURL(
      `${CORE_BASE}/ffmpeg-core.wasm`,
      "application/wasm"
    );

    await ffmpeg.load({ coreURL, wasmURL });
    instance = ffmpeg;
    return instance;
  })();

  return loadPromise;
}

/** Pre-warm ffmpeg on desktop only. Safe to call multiple times. */
export function prewarmFFmpeg(): void {
  if (warming || instance || loadPromise) return;
  if (isMobile()) return;
  warming = true;
  void getFFmpeg().catch(() => {
    // Pre-warm failures are non-fatal; conversion will retry on demand.
    warming = false;
    loadPromise = null;
  });
}

/** Terminate ffmpeg to free memory — used after mobile conversions. */
export function terminateFFmpeg(): void {
  try {
    instance?.terminate?.();
  } catch {
    /* ignore */
  }
  instance = null;
  loadPromise = null;
  warming = false;
}

/** Read a File/Blob into a Uint8Array via @ffmpeg/util.fetchFile. */
export async function readBytes(file: Blob): Promise<Uint8Array> {
  const { util } = await importFFmpeg();
  return (await util.fetchFile(file)) as Uint8Array;
}

/** Run an ffmpeg command with safe input/output filenames. */
export async function runFFmpeg(
  ffmpeg: AnyFFmpeg,
  args: string[]
): Promise<void> {
  await ffmpeg.exec(args);
}
