import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SelarasWangi",
  description: "Sistem rekomendasi parfum berbasis content-based filtering.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
