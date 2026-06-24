"use client";

import { Heart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LogoMark } from "./logo";
import { SettingsMenu } from "./settings-menu";

export function Header() {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b px-3">
      <a href="/" className="flex items-center" aria-label="ConvertIt home">
        <LogoMark />
      </a>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 rounded-full border-rose-200 px-3 text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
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
        <SettingsMenu />
      </div>
    </header>
  );
}
