import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mindset Coworking Control Center",
  description: "Panel de control para gestión de coworking",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="antialiased">{children}</body>
    </html>
  );
}
