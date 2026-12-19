import type { Metadata } from "next";
import "../globals.css";
import { bengali, inter } from "../fonts";
import Script from "next/script";
import { themeScript } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Whisper-Me Admin",
  robots: { index: false, follow: false },
  icons: { icon: "/icon.svg" },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" className={`${inter.variable} ${bengali.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-sand-50">
        <Script id="theme" strategy="beforeInteractive">{themeScript}</Script>
        {children}
      </body>
    </html>
  );
}
