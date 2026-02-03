"use client";

import { WalletInput } from "@/components/wallet-input";
import {
  BarChart3,
  Zap,
  Share2,
  Shield,
  TrendingUp,
  Eye,
} from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Instant Analysis",
    description:
      "Paste any Solana wallet and get a full P&L breakdown in seconds. No sign-up required.",
  },
  {
    icon: BarChart3,
    title: "Accurate Swap Parsing",
    description:
      "Correctly handles Jupiter multi-hop routing. We count your net trades, not intermediate hops.",
  },
  {
    icon: Share2,
    title: "Trench Cards",
    description:
      "Generate beautiful, shareable cards of your P&L to flex on X. One click to share.",
  },
];

const steps = [
  {
    num: "01",
    icon: Eye,
    title: "Paste Wallet",
    description: "Enter any Solana wallet address",
  },
  {
    num: "02",
    icon: TrendingUp,
    title: "See P&L",
    description: "Get a full breakdown of wins, losses, and ROI",
  },
  {
    num: "03",
    icon: Shield,
    title: "Share or Flex",
    description: "Generate a Trench Card and share on X",
  },
];

export default function Home() {
  return (
    <main className="flex flex-col items-center">
      {/* Hero Section */}
      <section className="w-full px-4 pt-16 sm:pt-24 pb-16 sm:pb-20">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm text-primary">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            Free Solana Wallet Analyzer
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold tracking-tight">
            Know your{" "}
            <span className="gradient-text">trenches.</span>
            <br />
            Flex your{" "}
            <span className="gradient-text">P&L.</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto">
            Paste any Solana wallet address and instantly see your trading
            performance. Win rate, biggest wins, worst losses — all in one
            beautiful dashboard.
          </p>

          {/* Wallet Input */}
          <div className="pt-4">
            <WalletInput size="large" />
          </div>

          {/* Social proof */}
          <p className="text-sm text-muted-foreground">
            🏴‍☠️ Used by degens in the trenches. No sign-up. No BS.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="w-full px-4 py-16 sm:py-20 border-t border-border/50">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12">
            How it works
          </h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {steps.map((step) => (
              <div
                key={step.num}
                className="relative text-center space-y-3"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 text-primary mx-auto">
                  <step.icon className="h-6 w-6" />
                </div>
                <div className="text-xs font-mono text-primary/60 tracking-widest">
                  STEP {step.num}
                </div>
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="text-sm text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="w-full px-4 py-16 sm:py-20 border-t border-border/50">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-12">
            Why SolPnL?
          </h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="glass-card rounded-xl p-6 hover:border-white/10 transition-all space-y-3"
              >
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 text-primary">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="w-full px-4 py-16 sm:py-20 border-t border-border/50">
        <div className="max-w-2xl mx-auto text-center space-y-6">
          <h2 className="text-2xl sm:text-3xl font-bold">
            Ready to check your bags?
          </h2>
          <p className="text-muted-foreground">
            Find out if you&apos;re a chad or getting rekt. No sign-up needed.
          </p>
          <WalletInput size="large" />
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full px-4 py-8 border-t border-border/50">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="text-lg">🏴‍☠️</span>
            <span className="font-semibold text-foreground">SolPnL</span>
            <span>— Know Your Trenches</span>
          </div>
          <div className="flex gap-6">
            <a
              href="https://twitter.com/solpnl"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
            >
              Twitter
            </a>
            <a
              href="https://github.com/solpnl"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-foreground transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
