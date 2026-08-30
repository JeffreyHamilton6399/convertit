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
          className="h-8 rounded-lg border px-3 text-xs font-medium shadow-none first:rounded-lg data-[state=on]:border-border data-[state=on]:bg-muted data-[state=on]:text-foreground dark:data-[state=on]:bg-muted dark:data-[state=on]:text-foreground"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
