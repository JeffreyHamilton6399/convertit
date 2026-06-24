"use client";

import * as React from "react";
import { ShieldCheck, Heart, Github, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ThemeToggle } from "./theme-toggle";

const SUPPORTED: { group: string; items: string[] }[] = [
  { group: "Images", items: ["PNG", "JPEG", "WebP", "AVIF", "HEIC", "GIF", "BMP", "SVG"] },
  { group: "Video", items: ["MP4", "WebM", "MOV", "MKV → GIF / audio"] },
  { group: "Audio", items: ["MP3", "WAV", "FLAC", "OGG", "M4A"] },
  { group: "Documents", items: ["PDF → PNG/JPEG", "Images → PDF"] },
];

export function SettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 p-0">
        <DialogHeader className="border-b px-4 py-3">
          <DialogTitle className="flex items-center gap-2 text-sm">
            <ShieldCheck className="size-4 text-emerald-600" />
            About &amp; Settings
          </DialogTitle>
          <DialogDescription className="sr-only">
            Privacy information, supported formats and theme settings.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[70vh] overflow-y-auto p-4 scrollbar-thin">
          <section className="mb-4">
            <p className="text-sm leading-relaxed text-foreground">
              Every online file converter uploads your files.{" "}
              <span className="font-medium text-emerald-600">This one doesn&apos;t.</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              All conversion happens locally in your browser with Canvas, Web
              Audio, ffmpeg.wasm, pdf-lib and pdf.js. No uploads, no sign-up, no
              tracking, no watermarks — ever.
            </p>
          </section>

          <section className="mb-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Supported conversions
            </h3>
            <div className="grid gap-2">
              {SUPPORTED.map((s) => (
                <div
                  key={s.group}
                  className="rounded-lg border bg-muted/30 px-3 py-2"
                >
                  <div className="text-xs font-medium">{s.group}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {s.items.join(" · ")}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="mb-4 flex items-center justify-between rounded-lg border px-3 py-2">
            <div>
              <div className="text-xs font-medium">Appearance</div>
              <div className="text-xs text-muted-foreground">Light, dark or system</div>
            </div>
            <ThemeToggle />
          </section>
        </div>

        <div className="flex flex-col gap-2 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="outline"
            size="sm"
            className="h-8 w-full gap-1.5 sm:w-auto"
            asChild
          >
            <a
              href="https://github.com/JeffreyHamilton6399"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Github className="size-3.5" /> Source
            </a>
          </Button>
          <Button
            size="sm"
            className="h-8 w-full gap-1.5 bg-rose-500 text-white hover:bg-rose-600 sm:w-auto"
            asChild
          >
            <a
              href="https://buymeacoffee.com/jeffreyscof"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Heart className="size-3.5" /> Donate
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { X };
