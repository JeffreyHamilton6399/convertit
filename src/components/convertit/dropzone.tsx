"use client";

import * as React from "react";
import { FileUp, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function Dropzone({ onFiles }: { onFiles: (files: File[]) => void }) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) onFiles(files);
  };

  return (
    <div className="flex h-full w-full items-center justify-center p-4">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "group relative mx-auto flex min-h-[300px] w-full max-w-md cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          dragging
            ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20"
            : "border-border hover:border-emerald-400 hover:bg-muted/40"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length) onFiles(files);
            e.target.value = "";
          }}
        />

        <div
          className={cn(
            "grid size-12 place-items-center rounded-full border transition-colors",
            dragging
              ? "border-emerald-500 bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40"
              : "border-border bg-muted text-muted-foreground group-hover:text-emerald-600"
          )}
        >
          <FileUp className="size-6" />
        </div>

        <p className="text-base font-semibold tracking-tight">Drop a file</p>
        <p className="max-w-[34ch] text-sm text-muted-foreground">
          Images, video, audio, documents, and 3D — converted in your browser.
        </p>
        <p className="text-xs text-muted-foreground/70">or click to browse</p>

        <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="size-3.5 text-emerald-500" />
          No uploads · No sign-up · 100% free
        </span>
      </label>
    </div>
  );
}
