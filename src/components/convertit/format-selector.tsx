"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import type { OutputTarget, FormatId } from "@/lib/types";

export function FormatSelector({
  outputs,
  value,
  onChange,
  className,
}: {
  outputs: OutputTarget[];
  value: FormatId | null;
  onChange: (v: FormatId) => void;
  className?: string;
}) {
  return (
    <ToggleGroup
      type="single"
      value={value ?? ""}
      onValueChange={(v) => {
        if (v) onChange(v as FormatId);
      }}
      variant="outline"
      className={cn("flex flex-wrap gap-2", className)}
    >
      {outputs.map((o) => (
        <ToggleGroupItem
          key={o.id}
          value={o.id}
          className="h-8 rounded-lg border px-3 text-xs font-medium shadow-none first:rounded-lg data-[state=on]:border-emerald-500 data-[state=on]:bg-emerald-50 data-[state=on]:text-emerald-700 dark:data-[state=on]:bg-emerald-950/40 dark:data-[state=on]:text-emerald-400"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
