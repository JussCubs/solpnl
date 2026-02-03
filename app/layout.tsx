import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SolPnL — Know Your Trenches",
  description:
    "Paste any Solana wallet and instantly see your trading P&L. Generate beautiful Trench Cards to flex on X.",
  keywords: ["solana", "pnl", "wallet", "analyzer", "trading", "trench card"],
  openGraph: {
    title: "SolPnL — Know Your Trenches",
    description:
      "Paste any Solana wallet and instantly see your trading P&L. Generate beautiful Trench Cards to flex on X.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SolPnL — Know Your Trenches",
    description:
      "Paste any Solana wallet and instantly see your trading P&L. Generate beautiful Trench Cards to flex on X.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <div className="min-h-screen bg-gradient-to-br from-background via-background to-purple-950/20">
          {children}
        </div>
      </body>
    </html>
  );
}
