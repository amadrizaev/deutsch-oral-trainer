import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Deutsch Oral Trainer — Goethe, telc, TestDaF, ÖSD",
  description: "Nemis tili og'zaki imtihonlariga AI yordamida tayyorgarlik trenajyori",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}