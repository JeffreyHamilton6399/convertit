// Conversion dispatcher — routes a single (from -> to) job to the right engine.

import type { ConvertResult, FormatId, ProgressCb } from "../types";
import { getOutputs } from "../routes";
import { convertImage } from "./images";
import { convertVideo } from "./video";
import { convertAudio } from "./audio";
import { imageToPdf, pdfToImage } from "./pdf";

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
      return convertVideo(file, from, to, onProgress);
    case "audio":
      return convertAudio(file, from, to, onProgress);
    case "pdf":
      if (from === "pdf") return pdfToImage(file, to, onProgress);
      return imageToPdf(file, from, onProgress);
  }
}
