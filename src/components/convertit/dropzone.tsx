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
          "group relative flex w-full max-w-xl cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors sm:py-16",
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
            "mb-4 grid size-14 place-items-center rounded-full border transition-colors",
            dragging
              ? "border-emerald-500 bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40"
              : "border-border bg-muted text-muted-foreground group-hover:text-emerald-600"
          )}
        >
          <FileUp className="size-6" />
        </div>

        <p className="text-lg font-semibold tracking-tight">
          Drop a file to convert
        </p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Images, video, audio, documents, 3D — converted in your browser.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="size-3.5 text-emerald-600" /> No uploads
          </span>
          <span className="text-border">·</span>
          <span>No sign-up</span>
          <span className="text-border">·</span>
          <span>100% free</span>
        </div>
      </label>
    </div>
  );
}
