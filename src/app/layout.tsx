import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Fontes salvas no projeto (Red Hat Display e Red Hat Text, licença OFL),
// para o build não depender do Google Fonts.
const display = localFont({
  src: "./fonts/RedHatDisplay-latin.woff2",
  variable: "--font-display",
  weight: "300 900",
  display: "swap",
});

const body = localFont({
  src: "./fonts/RedHatText-latin.woff2",
  variable: "--font-body",
  weight: "300 700",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Sussumo", template: "%s | Sussumo" },
  description: "Cursos e certificados Sussumo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
