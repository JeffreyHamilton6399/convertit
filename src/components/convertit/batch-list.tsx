"use client";

import * as React from "react";
import {
  Plus,
  Download,
  X,
  Loader2,
  Check,
  AlertTriangle,
  FileStack,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { FileItem, FormatId } from "@/lib/types";
import { formatBytes, getOutputs } from "@/lib/routes";
import { FileIconBadge } from "./file-icon";
import type { ConvertActions } from "./convert-card";

export interface BatchActions extends ConvertActions {
  onConvertAll: () => void;
  onDownloadAll: () => void;
  onCombineToPdf: () => void;
}

function StatusDot({ item }: { item: FileItem }) {
  if (item.status === "converting") {
    return (
      <span className="flex w-12 items-center justify-end gap-1 text-xs text-muted-foreground">
        <Loader2 className="size-3 animate-spin" />
        <span className="tabular-nums">{Math.round(item.progress * 100)}%</span>
      </span>
    );
  }
  if (item.status === "done") {
    return (
      <span className="flex w-12 items-center justify-end gap-1 text-xs text-emerald-600">
        <Check className="size-3.5" /> Done
      </span>
    );
  }
  if (item.status === "error") {
    return (
      <span
        className="flex w-12 items-center justify-end gap-1 text-xs text-amber-600"
        title={item.error}
      >
        <AlertTriangle className="size-3.5" /> Err
      </span>
    );
  }
  return <span className="w-12 text-right text-xs text-muted-foreground">—</span>;
}

function FileRow({
  item,
  actions,
}: {
  item: FileItem;
  actions: BatchActions;
}) {
  const outputs = getOutputs(item.input.id, item.input.animated);
  const done = item.status === "done" && !!item.result;

  return (
    <div className="flex items-center gap-2 p-2.5 sm:gap-3">
      <FileIconBadge category={item.input.category} className="size-8" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium leading-tight">
          {item.name}
        </div>
        <div className="text-xs text-muted-foreground">
          {item.input.label} · {formatBytes(item.size)}
          {done && (
            <span className="text-emerald-600">
              {" → "}
              {formatBytes(item.result!.size)}
            </span>
          )}
        </div>
      </div>

      <Select
        value={item.output ?? ""}
        onValueChange={(v) => actions.onSetOutput(item.id, v as FormatId)}
        disabled={item.status === "converting"}
      >
        <SelectTrigger className="h-8 w-[72px] shrink-0 rounded-lg px-2 text-xs sm:w-24">
          <SelectValue placeholder="Format" />
        </SelectTrigger>
        <SelectContent>
          {outputs.map((o) => (
            <SelectItem key={o.id} value={o.id} className="text-xs">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <StatusDot item={item} />

      {done ? (
        <Button
          size="icon"
          variant="ghost"
          className="size-8 shrink-0 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40"
          onClick={() => actions.onDownload(item.id)}
          aria-label="Download"
        >
          <Download className="size-4" />
        </Button>
      ) : (
        <span className="w-8 shrink-0" />
      )}

      <Button
        size="icon"
        variant="ghost"
        className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
        onClick={() => actions.onRemove(item.id)}
        aria-label="Remove"
        disabled={item.status === "converting"}
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}

export function BatchList({
  items,
  actions,
  converting,
  combining,
}: {
  items: FileItem[];
  actions: BatchActions;
  converting: boolean;
  combining: boolean;
}) {
  const allDone = items.length > 0 && items.every((i) => i.status === "done");
  const someConverting = items.some((i) => i.status === "converting");
  const imageItems = items.filter((i) => i.input.category === "image");
  const canCombinePdf = imageItems.length >= 2;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-3 p-3 sm:p-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-medium">
          {items.length} file{items.length === 1 ? "" : "s"}
          <span className="ml-2 text-xs font-normal text-muted-foreground">
            {items.filter((i) => i.status === "done").length}/{items.length} done
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5"
            onClick={actions.onAddFiles}
          >
            <Plus className="size-3.5" /> Add
          </Button>
          {canCombinePdf && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5"
              onClick={actions.onCombineToPdf}
              disabled={someConverting || combining}
              title="Combine all images into one PDF"
            >
              {combining ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FileStack className="size-3.5" />
              )}
              Combine PDF
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5"
            onClick={actions.onConvertAll}
            disabled={someConverting || allDone}
          >
            {someConverting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : null}
            Convert All
          </Button>
          <Button
            size="sm"
            className="h-8 gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
            onClick={actions.onDownloadAll}
            disabled={!items.some((i) => i.status === "done")}
          >
            <Download className="size-3.5" /> Download All
          </Button>
        </div>
      </div>

      {/* List */}
      <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="max-h-[60vh] divide-y overflow-y-auto scrollbar-thin">
          {items.map((item) => (
            <FileRow key={item.id} item={item} actions={actions} />
          ))}
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        {converting
          ? "Working locally — files stay on your device."
          : "All conversions run in your browser. Nothing is uploaded."}
      </p>
    </div>
  );
}
