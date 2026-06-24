import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/theme-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ConvertIt — Convert files in your browser. No uploads.",
  description:
    "Convert images, video, audio and documents between formats — entirely in your browser. No uploads, no sign-up, no watermarks. Your files never leave your device.",
  keywords: [
    "file converter",
    "image converter",
    "video converter",
    "audio converter",
    "pdf converter",
    "client-side converter",
    "private converter",
    "png to jpg",
    "mp4 to webm",
  ],
  authors: [{ name: "Jeffrey Hamilton" }],
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "ConvertIt — Convert files in your browser",
    description:
      "Images, video, audio, documents — converted in your browser. No uploads, no sign-up, no watermarks.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "ConvertIt — Convert files in your browser",
    description:
      "Convert images, video, audio and documents entirely in your browser. Your files never leave your device.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
