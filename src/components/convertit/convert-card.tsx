"use client";

import * as React from "react";
import { ArrowRight, Download, Plus, X, RotateCcw, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { FileItem, FormatId } from "@/lib/types";
import { formatBytes, getOutputs } from "@/lib/routes";
import { FileIconBadge } from "./file-icon";
import { FormatSelector } from "./format-selector";

export interface ConvertActions {
  onSetOutput: (id: string, out: FormatId) => void;
  onConvert: (id: string) => void;
  onDownload: (id: string) => void;
  onRemove: (id: string) => void;
  onAddFiles: () => void;
  onReset: (id: string) => void;
}

export function ConvertCard({
  item,
  actions,
}: {
  item: FileItem;
  actions: ConvertActions;
}) {
  const outputs = getOutputs(item.input.id, item.input.animated);
  const target = outputs.find((o) => o.id === item.output);
  const converting = item.status === "converting";
  const done = item.status === "done" && !!item.result;

  return (
    <div className="mx-auto w-full max-w-2xl p-3 sm:p-4">
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        {/* File info bar */}
        <div className="flex items-center gap-3 border-b p-3">
          <FileIconBadge category={item.input.category} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{item.name}</div>
            <div className="text-xs text-muted-foreground">
              {item.input.label}
              {item.input.animated ? " (animated)" : ""} · {formatBytes(item.size)}
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0"
            onClick={actions.onAddFiles}
            aria-label="Add more files"
          >
            <Plus className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
            onClick={() => actions.onRemove(item.id)}
            aria-label="Remove file"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="space-y-3 p-3">
          <div>
            <div className="mb-2 text-xs font-medium text-muted-foreground">
              Convert to
            </div>
            <FormatSelector
              outputs={outputs}
              value={item.output}
              onChange={(v) => actions.onSetOutput(item.id, v)}
            />
          </div>

          {converting && (
            <div className="space-y-1.5">
              <Progress
                value={Math.round(item.progress * 100)}
                className="h-2 bg-emerald-100 [&>[data-slot=progress-indicator]]:bg-emerald-600"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Converting…</span>
                <span className="tabular-nums">
                  {Math.round(item.progress * 100)}%
                </span>
              </div>
            </div>
          )}

          {item.error && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
              {item.error}
            </div>
          )}

          {done ? (
            <div className="rounded-lg border bg-muted/40 p-3">
              <div className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <Download className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">
                    {item.result!.filename}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatBytes(item.result!.size)}
                  </div>
                </div>
                <Button
                  size="sm"
                  className="h-8 shrink-0 gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                  onClick={() => actions.onDownload(item.id)}
                >
                  <Download className="size-3.5" /> Download
                </Button>
              </div>
              <div className="mt-2 flex items-center justify-between border-t pt-2">
                <span className="text-xs text-muted-foreground">
                  Saved {item.result!.size < item.size ? `${Math.round((1 - item.result!.size / item.size) * 100)}% smaller` : "ready"}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 gap-1.5 px-2 text-xs"
                  onClick={() => actions.onReset(item.id)}
                >
                  <RotateCcw className="size-3" /> Convert again
                </Button>
              </div>
            </div>
          ) : (
            <Button
              className={cn(
                "h-10 w-full gap-2 bg-emerald-600 text-white hover:bg-emerald-700",
                converting && "opacity-70"
              )}
              disabled={!item.output || converting}
              onClick={() => actions.onConvert(item.id)}
            >
              {converting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Converting…
                </>
              ) : (
                <>
                  <ArrowRight className="size-4" /> Convert to {target?.label ?? "…"}
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        Converted locally — your file never left this device.
      </p>
    </div>
  );
}
