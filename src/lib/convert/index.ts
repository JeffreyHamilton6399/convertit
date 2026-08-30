// Conversion dispatcher - routes a single (from -> to) job to the right engine.

import type { ConvertResult, FormatId, ProgressCb } from "../types";
import { getFormatMeta, getOutputs } from "../routes";
import { convertImage } from "./images";
import { convertVideo } from "./video";
import { convertAudio, convertAudioViaFFmpeg } from "./audio";
import { imageToPdf, pdfToImage, textToPdf } from "./pdf";

export async function convertFile(
  file: File,
  from: FormatId,
  to: FormatId,
  onProgress?: ProgressCb
): Promise<ConvertResult> {
  const target = getOutputs(from).find((o) => o.id === to);
  if (!target) throw new Error(`No conversion route from ${from} to ${to}`);

  switch (target.engine) {
    case "canvas":
      return convertImage(file, from, to, onProgress);

    case "ffmpeg":
      // Audio -> OGG/FLAC uses ffmpeg's encoders directly; everything else
      // (video, animated GIF -> video) goes through the video engine.
      if (getFormatMeta(from).category === "audio") {
        return convertAudioViaFFmpeg(file, from, to, onProgress);
      }
      return convertVideo(file, from, to, onProgress);

    case "audio":
      return convertAudio(file, from, to, onProgress);

    case "pdf":
      if (from === "pdf") return pdfToImage(file, to, onProgress);
      if (from === "txt" || from === "md") return textToPdf(file, from, onProgress);
      return imageToPdf(file, from, onProgress);

    case "three": {
      // three.js plus its loaders/exporters is the heaviest engine here, and
      // most jobs never touch it - pull it in only for an actual 3D job.
      const { convert3D } = await import("./three");
      return convert3D(file, from, to, onProgress);
    }
  }
}
