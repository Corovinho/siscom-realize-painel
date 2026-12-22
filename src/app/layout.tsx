import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Realize — Painel SISCOM",
  description: "Consulta em tempo real de Ordens de Serviço, Financeiro, Clientes e Produtos do SISCOM.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
