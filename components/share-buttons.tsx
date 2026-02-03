"use client";

import { useState } from "react";
import { AnalysisResult } from "@/lib/types";
import { formatUsd } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Share2, Copy, Check, Image } from "lucide-react";

interface ShareButtonsProps {
  result: AnalysisResult;
}

export function ShareButtons({ result }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [generatingCard, setGeneratingCard] = useState(false);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://solpnl.xyz";
  const walletUrl = `${appUrl}/wallet/${result.wallet}`;

  const tweetText = [
    `My Solana trenches for the last ${result.period} 🏴‍☠️`,
    "",
    `💰 ${result.totalPnlUsd >= 0 ? "+" : ""}${formatUsd(result.totalPnlUsd)} P&L`,
    `🎯 ${(result.winRate * 100).toFixed(0)}% win rate`,
    result.biggestWin
      ? `🏆 Best win: ${result.biggestWin.token} ${formatUsd(result.biggestWin.pnlUsd)}`
      : null,
    "",
    `Check yours at solpnl.xyz`,
  ]
    .filter(Boolean)
    .join("\n");

  const shareToX = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(walletUrl)}`;
    window.open(url, "_blank");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(walletUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const input = document.createElement("input");
      input.value = walletUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const openTrenchCard = () => {
    setGeneratingCard(true);

    const params = new URLSearchParams({
      pnl: result.totalPnlUsd.toString(),
      wr: result.winRate.toString(),
      w: result.wins.toString(),
      t: result.totalTrades.toString(),
      p: result.period,
    });

    if (result.biggestWin) {
      params.set("bw", result.biggestWin.token);
      params.set("bwp", formatUsd(result.biggestWin.pnlUsd));
    }
    if (result.biggestLoss) {
      params.set("wl", result.biggestLoss.token);
      params.set("wlp", formatUsd(result.biggestLoss.pnlUsd));
    }

    const ogUrl = `/api/og/${result.wallet}?${params.toString()}`;
    window.open(ogUrl, "_blank");
    setGeneratingCard(false);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={shareToX} variant="glow" size="sm" className="gap-2">
        <Share2 className="h-4 w-4" />
        Share to X
      </Button>

      <Button
        onClick={openTrenchCard}
        variant="outline"
        size="sm"
        className="gap-2"
        disabled={generatingCard}
      >
        <Image className="h-4 w-4" />
        Trench Card
      </Button>

      <Button
        onClick={copyLink}
        variant="outline"
        size="sm"
        className="gap-2"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4 text-profit" />
            Copied!
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            Copy Link
          </>
        )}
      </Button>
    </div>
  );
}
