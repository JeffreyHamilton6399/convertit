# ConvertIt

Convert files between formats **entirely in your browser**. Images, video, audio,
documents — drop a file, pick the output format, download. No uploads, no
sign-up, no watermarks. Your files never leave your device.

> Every online file converter uploads your files. This one doesn't.

## Supported conversions

### Images (Canvas API / OffscreenCanvas)
- PNG → JPEG, WebP, AVIF
- JPEG → PNG, WebP, AVIF
- WebP → PNG, JPEG, AVIF
- AVIF → PNG, JPEG, WebP
- HEIC → JPEG, PNG, WebP (decode via `heic2any`)
- GIF → PNG, JPEG, WebP (static first frame) or MP4, WebM (animated → video)
- BMP → PNG, JPEG, WebP
- SVG → PNG, JPEG (rasterise at 2×)
- Any image → PDF

### Video (ffmpeg.wasm)
- MP4 → WebM, GIF
- WebM → MP4, GIF
- MOV → MP4, WebM
- MKV → MP4, WebM
- Any video → extract audio as MP3 or WAV

### Audio (Web Audio API + lamejs)
- MP3 → WAV, OGG
- WAV → MP3, OGG
- FLAC → MP3, WAV, OGG
- OGG → MP3, WAV
- M4A → MP3, WAV

### Documents (pdf-lib + pdfjs-dist)
- PDF → PNG, JPEG (all pages, stacked)
- Images → PDF (combine multiple images into one PDF)

## Tech stack
- **Next.js 16** + TypeScript + Tailwind CSS 4 + shadcn/ui
- **100% client-side** — no backend, no analytics, no tracking
- `ffmpeg.wasm` for video/audio (lazy-loaded, single-threaded core, no COEP required)
- Canvas API + OffscreenCanvas for images
- Web Audio API + `@breezystack/lamejs` for audio
- `pdf-lib` + `pdfjs-dist` for PDF
- `heic2any` for HEIC decoding
- `bun` package manager

## Privacy
- All conversion happens locally in your browser.
- Files are never uploaded anywhere.
- `localStorage` stores only your theme preference.
- No analytics, no tracking, no watermarks.

## Develop
```bash
bun install
bun run dev      # http://localhost:3000
bun run lint
```

The `pdfjs` worker is vendored at `public/pdf.worker.min.mjs`. The `ffmpeg` core
(WASM) is fetched from a CDN at runtime and turned into a blob URL so it runs
fully client-side.

## Deploy
Deploy to **Vercel** from GitHub — no environment variables required.

1. Push this repository to GitHub.
2. Import the repo in Vercel.
3. Framework preset: **Next.js**. Build command: `next build`. No env vars.
4. Deploy.

Because everything runs client-side, it also deploys to any static host /
edge network without configuration.

## Author
**Jeffrey Hamilton** — [GitHub](https://github.com/JeffreyHamilton6399)

Donate: [buymeacoffee.com/jeffreyscof](https://buymeacoffee.com/jeffreyscof)
