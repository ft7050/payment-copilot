
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Payment Copilot",
  description:
    "Agente de IA para otimização dos custos de recebimento de PMEs.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
