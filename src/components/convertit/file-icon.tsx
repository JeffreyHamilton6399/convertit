import { FileImage, Film, Music, FileText, Box, File } from "lucide-react";
import type { FormatCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAP: Record<FormatCategory, typeof FileImage> = {
  image: FileImage,
  video: Film,
  audio: Music,
  document: FileText,
  "3d": Box,
};

export function FileIcon({
  category,
  className,
}: {
  category: FormatCategory;
  className?: string;
}) {
  const Icon = MAP[category] ?? File;
  return <Icon className={cn("size-4", className)} />;
}

const TONE: Record<FormatCategory, string> = {
  image: "text-sky-600 bg-sky-50 dark:bg-sky-950/40 dark:text-sky-400",
  video: "text-violet-600 bg-violet-50 dark:bg-violet-950/40 dark:text-violet-400",
  audio: "text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400",
  document: "text-rose-600 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400",
  "3d": "text-teal-600 bg-teal-50 dark:bg-teal-950/40 dark:text-teal-400",
};

export function FileIconBadge({
  category,
  className,
}: {
  category: FormatCategory;
  className?: string;
}) {
  const Icon = MAP[category] ?? File;
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-lg",
        TONE[category],
        className
      )}
    >
      <Icon className="size-4" />
    </span>
  );
}
