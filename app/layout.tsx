import type { Metadata, Viewport } from "next";
import { site } from "@/site.config";
import "react-image-crop/dist/ReactCrop.css";
import "./globals.css";
import { Noto_Sans_Telugu } from "next/font/google";

const telugu = Noto_Sans_Telugu({ subsets: ["telugu", "latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${site.name} | ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.tagline,
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="te">
      <body className={telugu.className}>{children}</body>
    </html>
  );
}
