"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

type LegalType = "terms" | "privacy";

interface Props {
  type: LegalType | null;
  onOpenChange: (open: boolean) => void;
}

const TITLES: Record<LegalType, string> = {
  terms: "Terms of Service",
  privacy: "Privacy Policy",
};

function TermsBody() {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
      <p>
        By using ConvertIt you agree to these terms. ConvertIt is a free,
        client-side file conversion tool that runs entirely in your browser.
      </p>
      <p className="font-medium text-foreground">Use of the service</p>
      <p>
        You may use ConvertIt for any lawful purpose. You are responsible for
        the files you convert and for ensuring you have the rights to do so.
        ConvertIt does not upload, store, or transmit your files — all
        conversion happens locally on your device.
      </p>
      <p className="font-medium text-foreground">No warranty</p>
      <p>
        ConvertIt is provided &quot;as is&quot; without warranties of any kind.
        We do not guarantee that every conversion will succeed or that the
        output will be suitable for your purpose. Converted files are generated
        by your browser and may vary depending on the codecs and APIs your
        device supports.
      </p>
      <p className="font-medium text-foreground">Limitation of liability</p>
      <p>
        To the fullest extent permitted by law, the author of ConvertIt shall
        not be liable for any damages arising from the use or inability to use
        this tool.
      </p>
      <p className="font-medium text-foreground">Changes</p>
      <p>
        These terms may be updated. Continued use of ConvertIt after a change
        constitutes acceptance of the revised terms.
      </p>
    </div>
  );
}

function PrivacyBody() {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
      <p className="font-medium text-foreground">
        Your files never leave your device.
      </p>
      <p>
        ConvertIt is 100% client-side. Every conversion is performed locally in
        your browser using the Canvas API, Web Audio API, ffmpeg.wasm, pdf-lib
        and pdf.js. No file you drop is ever uploaded to a server.
      </p>
      <p className="font-medium text-foreground">No accounts, no tracking</p>
      <p>
        ConvertIt has no sign-up, no accounts, no analytics, no cookies and no
        third-party tracking. We do not collect personal data.
      </p>
      <p className="font-medium text-foreground">Local storage</p>
      <p>
        The only things stored on your device are your theme preference and the
        fact that you have accepted these terms — both kept in your
        browser&apos;s <code className="text-foreground">localStorage</code>.
        You can clear this at any time from your browser settings.
      </p>
      <p className="font-medium text-foreground">Third-party resources</p>
      <p>
        The ffmpeg WebAssembly core is fetched once from a public CDN and run
        locally. No file data is sent to that CDN — only the core library
        itself is downloaded.
      </p>
      <p className="font-medium text-foreground">Contact</p>
      <p>
        Questions about privacy? Open an issue at the project&apos;s source
        repository.
      </p>
    </div>
  );
}

export function LegalDialog({ type, onOpenChange }: Props) {
  const open = type !== null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] gap-0 p-0">
        <DialogHeader className="border-b px-4 py-3">
          <DialogTitle className="text-sm">
            {type ? TITLES[type] : ""}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Legal document — {type ? TITLES[type] : ""}.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[70vh]">
          <div className="px-4 py-4">
            {type === "terms" && <TermsBody />}
            {type === "privacy" && <PrivacyBody />}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
