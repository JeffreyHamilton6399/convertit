"use client";

import * as React from "react";
import { ShieldCheck, FileText, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LogoMark } from "./logo";
import { LegalDialog } from "./legal-dialog";

const STORAGE_KEY = "convertit:consent-v1";

type LegalType = "terms" | "privacy";

export function ConsentGate({ children }: { children: React.ReactNode }) {
  const [accepted, setAccepted] = React.useState<boolean | null>(null);
  const [legal, setLegal] = React.useState<LegalType | null>(null);

  React.useEffect(() => {
    try {
      setAccepted(localStorage.getItem(STORAGE_KEY) === "true");
    } catch {
      setAccepted(false);
    }
  }, []);

  const accept = React.useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {
      /* storage may be unavailable; allow through anyway */
    }
    setAccepted(true);
  }, []);

  // Still resolving — render nothing to avoid a flash of the gated app.
  if (accepted === null) return null;
  if (accepted) return <>{children}</>;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm">
          <div className="mb-4 flex flex-col items-center text-center">
            <LogoMark />
            <div className="mt-4 grid size-10 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
              <ShieldCheck className="size-5" />
            </div>
            <h1 className="mt-3 text-lg font-semibold tracking-tight">
              Your files never leave your device
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              ConvertIt runs entirely in your browser — no uploads, no sign-up,
              no tracking. Before you start, please review the terms.
            </p>
          </div>

          <div className="mb-5 space-y-2">
            <button
              type="button"
              onClick={() => setLegal("terms")}
              className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50"
            >
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1">Terms of Service</span>
              <span className="text-xs text-muted-foreground">Read</span>
            </button>
            <button
              type="button"
              onClick={() => setLegal("privacy")}
              className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50"
            >
              <ShieldCheck className="size-4 shrink-0 text-muted-foreground" />
              <span className="flex-1">Privacy Policy</span>
              <span className="text-xs text-muted-foreground">Read</span>
            </button>
          </div>

          <Button
            className="h-10 w-full gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
            onClick={accept}
          >
            I agree — continue <ArrowRight className="size-4" />
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            By continuing you accept the Terms of Service and Privacy Policy.
          </p>
        </div>
      </main>

      <LegalDialog type={legal} onOpenChange={(o) => !o && setLegal(null)} />
    </div>
  );
}
