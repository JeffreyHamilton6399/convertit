"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Settings, Sun, Moon, Github, FileText, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LegalDialog } from "./legal-dialog";

type LegalType = "terms" | "privacy";

export function SettingsMenu() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [legal, setLegal] = React.useState<LegalType | null>(null);
  React.useEffect(() => setMounted(true), []);

  const isDark = mounted && theme === "dark";

  // Flip light <-> dark. preventDefault keeps the dropdown open so the user
  // sees the icon/label update immediately.
  const handleFlip = (e: React.SyntheticEvent) => {
    e.preventDefault();
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 rounded-full p-0"
            aria-label="Settings"
          >
            <Settings className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={handleFlip}>
            {isDark ? (
              <Moon className="size-4 text-emerald-600" />
            ) : (
              <Sun className="size-4 text-amber-500" />
            )}
            <span>
              Appearance:{" "}
              <span className="font-medium">
                {mounted ? (isDark ? "Dark" : "Light") : "Light"}
              </span>
            </span>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem asChild>
            <a
              href="https://github.com/JeffreyHamilton6399"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Github className="size-4" /> Source code
            </a>
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={() => setLegal("terms")}>
            <FileText className="size-4" /> Terms of Service
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={() => setLegal("privacy")}>
            <ShieldCheck className="size-4" /> Privacy Policy
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <LegalDialog type={legal} onOpenChange={(o) => !o && setLegal(null)} />
    </>
  );
}
