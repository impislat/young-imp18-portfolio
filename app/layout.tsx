import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Young imp18 — Mixing & Sound",
  description: "Сведение, обработка вокала и мастеринг. Звук с характером.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>;
}
