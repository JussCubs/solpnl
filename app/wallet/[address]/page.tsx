"use client";

import { useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useAnalysisStore } from "@/store/analysis";
import { WalletInput } from "@/components/wallet-input";
import { PnLSummary } from "@/components/pnl-summary";
import { TokenTable } from "@/components/token-table";
import { PeriodFilter } from "@/components/period-filter";
import { ShareButtons } from "@/components/share-buttons";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import { shortenAddress } from "@/lib/utils";
import { ArrowLeft, AlertCircle, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function WalletPage() {
  const params = useParams();
  const address = params.address as string;

  const { result, isLoading, error, period, analyze, setPeriod } =
    useAnalysisStore();

  const runAnalysis = useCallback(() => {
    if (address) {
      analyze(address, period as "7d" | "30d" | "90d" | "all");
    }
  }, [address, period, analyze]);

  useEffect(() => {
    // Only re-analyze if wallet changed or no result yet
    if (address && (!result || result.wallet !== address)) {
      runAnalysis();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  const handlePeriodChange = (newPeriod: string) => {
    setPeriod(newPeriod as "7d" | "30d" | "90d" | "all");
  };

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">
              <span className="text-lg mr-1">🏴‍☠️</span>
              <span className="font-semibold text-foreground">SolPnL</span>
            </span>
          </Link>
          <div className="flex-1 max-w-xl">
            <WalletInput isLoading={isLoading} />
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
        {/* Wallet Info + Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold">
                {shortenAddress(address, 6)}
              </h1>
              <a
                href={`https://solscan.io/account/${address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
            <p className="text-sm text-muted-foreground mt-1 font-mono">
              {address}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <PeriodFilter
              value={period}
              onChange={handlePeriodChange}
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Error state */}
        {error && (
          <Card className="border-red-500/50 bg-red-500/5">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-red-400 shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-red-400">Analysis Error</p>
                <p className="text-sm text-muted-foreground">{error}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={runAnalysis}
              >
                Retry
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Loading state */}
        {isLoading && <LoadingSkeleton />}

        {/* Results */}
        {!isLoading && !error && result && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Share buttons */}
            <ShareButtons result={result} />

            {/* P&L Summary */}
            <PnLSummary result={result} />

            {/* Token breakdown */}
            <TokenTable tokens={result.tokens} />

            {/* Share CTA at bottom */}
            {result.tokens.length > 0 && (
              <div className="text-center py-6 space-y-3">
                <p className="text-muted-foreground">
                  🏴‍☠️ Like what you see? Flex your card.
                </p>
                <ShareButtons result={result} />
              </div>
            )}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !error && result && result.tokens.length === 0 && (
          <Card className="glass-card">
            <CardContent className="p-12 text-center space-y-3">
              <p className="text-4xl">🏜️</p>
              <h3 className="text-xl font-semibold">No trades found</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                This wallet has no swap transactions in the selected period.
                Try extending the time range or checking a different wallet.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
