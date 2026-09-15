import type { Metadata } from "next";
import "./globals.css";
import { ScoutMapEnhancer } from "@/components/scout-map-enhancer";

export const metadata: Metadata = {
  title: "Pixly Scout",
  description: "Explora el mercado, detecta necesidad digital y prioriza oportunidades comerciales para Pixly.",
  icons: {
    icon: "/pixly-logo.png",
    shortcut: "/pixly-logo.png",
    apple: "/pixly-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased">
        {children}
        <ScoutMapEnhancer />
      </body>
    </html>
  );
}
