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
- TXT / Markdown → PDF (paginated, wrapped text)

### 3D models (three.js)
- OBJ → GLB, STL, PLY
- STL → GLB, OBJ, PLY
- PLY → GLB, OBJ, STL
- glTF / GLB → OBJ, STL, PLY
- Collada (DAE) → GLB, OBJ, STL, PLY
- FBX → GLB, OBJ, STL, PLY
- 3MF → GLB, OBJ, STL, PLY

> 3D conversion handles mesh geometry. Materials are preserved where the target
> format supports them (GLB), and simplified for geometry-only formats
> (STL/PLY). Animations/skeletons and Draco-compressed glTF are out of scope.
> STEP/IGES (CAD) are not supported in the browser.

## Tech stack
- **Next.js 16** + TypeScript + Tailwind CSS 4 + shadcn/ui
- **100% client-side** — no backend, no analytics, no tracking
- `ffmpeg.wasm` for video/audio (lazy-loaded, single-threaded core, no COEP required)
- Canvas API + OffscreenCanvas for images
- Web Audio API + `@breezystack/lamejs` for audio
- `pdf-lib` + `pdfjs-dist` for PDF
- `three.js` for 3D model conversion (OBJ, STL, PLY, glTF/GLB, Collada, FBX, 3MF)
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

1. Push this repository to GitHub:
   ```bash
   git add -A
   git commit -m "ConvertIt — client-side file converter"
   git remote add origin https://github.com/JeffreyHamilton6399/convertit.git
   git push -u origin main
   ```
   (Authenticate with `gh auth login` or Git Credential Manager — never put a
   token in the repo.)
2. In Vercel, **Add New → Project → Import** the GitHub repo.
3. Framework preset auto-detects **Next.js**. Defaults are correct — leave
   Build Command (`next build`) and Output Directory blank. **No env vars.**
4. Click **Deploy**.

Everything runs client-side, so it also works on any static host (Netlify,
Cloudflare Pages) with no configuration.

## Author
**Jeffrey Hamilton** — [GitHub](https://github.com/JeffreyHamilton6399)

Donate: [buymeacoffee.com/jeffreyscof](https://buymeacoffee.com/jeffreyscof)
