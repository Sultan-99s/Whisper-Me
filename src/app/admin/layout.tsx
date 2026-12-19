import type { Metadata } from "next";
import "../globals.css";
import { bengali, inter } from "../fonts";

export const metadata: Metadata = {
  title: "Whisper-Me Admin",
  robots: { index: false, follow: false },
  icons: { icon: "/icon.svg" },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="en" className={`${inter.variable} ${bengali.variable}`}>
      <body className="min-h-screen bg-sand-50">{children}</body>
    </html>
  );
}
