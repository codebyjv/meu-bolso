import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Meu Bolso / controle financeiro pessoal",
    template: "%s / Meu Bolso",
  },
  description:
    "Controle financeiro pessoal com importação de extrato OFX/CSV, categorização automática, orçamento mensal e dashboard em papel-moeda.",
};

export const viewport: Viewport = {
  themeColor: "#f4f1ea",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
