"use client";

import * as React from "react";

import { useToast } from "@/hooks/use-toast";
import type { FileItem, FormatId } from "@/lib/types";
import { detectFormat, getOutputs } from "@/lib/routes";
import { convertFile } from "@/lib/convert";
import { imagesToPdf } from "@/lib/convert/pdf";
import { isMobile, prewarmFFmpeg } from "@/lib/convert/ffmpeg";
import { Header } from "@/components/convertit/header";
import { Footer } from "@/components/convertit/footer";
import { Dropzone } from "@/components/convertit/dropzone";
import { ConvertCard, type ConvertActions } from "@/components/convertit/convert-card";
import { BatchList, type BatchActions } from "@/components/convertit/batch-list";
import { SettingsDialog } from "@/components/convertit/settings-dialog";

const MOBILE_VIDEO_LIMIT = 100 * 1024 * 1024; // 100 MB

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function makeId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function Home() {
  const [items, setItems] = React.useState<FileItem[]>([]);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [combining, setCombining] = React.useState(false);
  const addInputRef = React.useRef<HTMLInputElement>(null);
  const itemsRef = React.useRef<FileItem[]>([]);
  const { toast } = useToast();

  React.useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // Pre-warm ffmpeg on desktop so the first video/audio convert is instant.
  React.useEffect(() => {
    prewarmFFmpeg();
  }, []);

  // ---- file intake ----------------------------------------------------------
  const addFiles = React.useCallback(
    async (files: File[]) => {
      const next: FileItem[] = [];
      let unsupported = 0;
      for (const file of files) {
        const input = await detectFormat(file);
        if (!input) {
          unsupported++;
          continue;
        }
        const outputs = getOutputs(input.id, input.animated);
        next.push({
          id: makeId(),
          file,
          name: file.name,
          size: file.size,
          input,
          output: outputs[0]?.id ?? null,
          status: "idle",
          progress: 0,
        });
      }
      if (unsupported > 0) {
        toast({
          title: `${unsupported} file${unsupported === 1 ? "" : "s"} unsupported`,
          description: "Drop images, video, audio or PDF files.",
          variant: "destructive",
        });
      }
      if (next.length) {
        setItems((prev) => [...prev, ...next]);
      }
    },
    [toast]
  );

  const triggerAddFiles = React.useCallback(() => {
    addInputRef.current?.click();
  }, []);

  // ---- per-item actions -----------------------------------------------------
  const setOutput = React.useCallback((id: string, out: FormatId) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? { ...it, output: out, status: "idle", progress: 0, result: undefined, error: undefined }
          : it
      )
    );
  }, []);

  const removeItem = React.useCallback((id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  const resetItem = React.useCallback((id: string) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? { ...it, status: "idle", progress: 0, result: undefined, error: undefined }
          : it
      )
    );
  }, []);

  const download = React.useCallback((id: string) => {
    const item = itemsRef.current.find((i) => i.id === id);
    if (!item?.result) return;
    downloadBlob(item.result.blob, item.result.filename);
  }, []);

  // ---- conversion core ------------------------------------------------------
  const convertOne = React.useCallback(
    async (id: string) => {
      const item = itemsRef.current.find((i) => i.id === id);
      if (!item || !item.output || item.status === "converting") return;

      // Mobile video size guard.
      if (
        isMobile() &&
        item.input.category === "video" &&
        item.size > MOBILE_VIDEO_LIMIT
      ) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === id
              ? {
                  ...it,
                  status: "error",
                  error: "Video exceeds the 100 MB mobile limit. Try on desktop.",
                }
              : it
          )
        );
        return;
      }

      setItems((prev) =>
        prev.map((it) =>
          it.id === id
            ? { ...it, status: "converting", progress: 0, error: undefined, result: undefined }
            : it
        )
      );

      try {
        const result = await convertFile(item.file, item.input.id, item.output, (p) => {
          setItems((prev) =>
            prev.map((it) =>
              it.id === id ? { ...it, progress: p } : it
            )
          );
        });
        setItems((prev) =>
          prev.map((it) =>
            it.id === id
              ? {
                  ...it,
                  status: "done",
                  progress: 1,
                  result: {
                    blob: result.blob,
                    filename: result.filename,
                    mime: result.mime,
                    size: result.blob.size,
                  },
                }
              : it
          )
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Conversion failed. Try another format.";
        setItems((prev) =>
          prev.map((it) =>
            it.id === id ? { ...it, status: "error", error: message } : it
          )
        );
      }
    },
    []
  );

  const convertAll = React.useCallback(async () => {
    const queue = itemsRef.current
      .filter((i) => i.output && i.status !== "done" && i.status !== "converting")
      .map((i) => i.id);
    if (!queue.length) return;

    // Run two conversions at a time to keep the browser responsive.
    const pool = [...queue];
    const workers = Array.from({ length: Math.min(2, pool.length) }, async () => {
      while (pool.length) {
        const id = pool.shift();
        if (!id) break;
        await convertOne(id);
      }
    });
    await Promise.all(workers);
  }, [convertOne]);

  const downloadAll = React.useCallback(() => {
    const done = itemsRef.current.filter((i) => i.status === "done" && i.result);
    done.forEach((it, idx) => {
      // Stagger downloads so the browser doesn't block multi-file save.
      setTimeout(() => downloadBlob(it.result!.blob, it.result!.filename), idx * 350);
    });
  }, []);

  const combineToPdf = React.useCallback(async () => {
    const imgs = itemsRef.current.filter((i) => i.input.category === "image");
    if (imgs.length < 2) return;
    setCombining(true);
    try {
      const result = await imagesToPdf(
        imgs.map((i) => ({ file: i.file, from: i.input.id })),
        "combined",
        () => {}
      );
      downloadBlob(result.blob, result.filename);
      toast({
        title: "Combined into PDF",
        description: `${imgs.length} images · ${result.filename}`,
      });
    } catch (err) {
      toast({
        title: "Could not combine to PDF",
        description: err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setCombining(false);
    }
  }, [toast]);

  // ---- shared action bundle -------------------------------------------------
  const actions: ConvertActions = {
    onSetOutput: setOutput,
    onConvert: convertOne,
    onDownload: download,
    onRemove: removeItem,
    onAddFiles: triggerAddFiles,
    onReset: resetItem,
  };
  const batchActions: BatchActions = {
    ...actions,
    onConvertAll: convertAll,
    onDownloadAll: downloadAll,
    onCombineToPdf: combineToPdf,
  };

  const anyConverting = items.some((i) => i.status === "converting");

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <Header onOpenSettings={() => setSettingsOpen(true)} />

      <main className="flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <Dropzone onFiles={addFiles} />
        ) : items.length === 1 ? (
          <ConvertCard item={items[0]} actions={actions} />
        ) : (
          <BatchList
            items={items}
            actions={batchActions}
            converting={anyConverting}
            combining={combining}
          />
        )}
      </main>

      <Footer />

      {/* Hidden input for "add more files" from the convert card / batch list. */}
      <input
        ref={addInputRef}
        type="file"
        multiple
        className="sr-only"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) void addFiles(files);
          e.target.value = "";
        }}
      />

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />

      {/* Hint shown briefly when ffmpeg is loading on first video convert. */}
      {anyConverting && (
        <span className="sr-only" aria-live="polite">
          Converting files locally in your browser.
        </span>
      )}
    </div>
  );
}
