import type { Metadata } from "next";
import "../globals.css";
import { bengali, inter, outfit } from "../fonts";
import Script from "next/script";
import { themeScript } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Whisper-Me Admin",
  robots: { index: false, follow: false },
  icons: { icon: [{ url: "/favicon-48.png", sizes: "48x48", type: "image/png" }, { url: "/icon-512.png", sizes: "512x512", type: "image/png" }], apple: "/apple-touch-icon.png" },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" className={`${inter.variable} ${bengali.variable} ${outfit.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-sand-50">
        <Script id="theme" strategy="beforeInteractive">{themeScript}</Script>
        {children}
      </body>
    </html>
  );
}
