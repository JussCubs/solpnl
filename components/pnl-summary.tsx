"use client";

import { AnalysisResult } from "@/lib/types";
import { formatUsd, formatPercent } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import {
  TrendingUp,
  TrendingDown,
  Target,
  BarChart3,
  Trophy,
  Skull,
} from "lucide-react";

interface PnLSummaryProps {
  result: AnalysisResult;
}

function StatCard({
  icon: Icon,
  label,
  value,
  subValue,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  subValue?: string;
  color?: string;
}) {
  return (
    <Card className="glass-card hover:border-white/10 transition-all">
      <CardContent className="p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`h-4 w-4 ${color || "text-muted-foreground"}`} />
          <span className="text-xs sm:text-sm text-muted-foreground uppercase tracking-wider">
            {label}
          </span>
        </div>
        <p className={`text-xl sm:text-2xl lg:text-3xl font-bold ${color || "text-foreground"}`}>
          {value}
        </p>
        {subValue && (
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {subValue}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function PnLSummary({ result }: PnLSummaryProps) {
  const isProfit = result.totalPnlUsd >= 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
      {/* Total P&L — spans full width on mobile */}
      <div className="col-span-2 lg:col-span-1">
        <Card className="glass-card border-white/10 glow-purple">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-2 mb-2">
              {isProfit ? (
                <TrendingUp className="h-5 w-5 text-profit" />
              ) : (
                <TrendingDown className="h-5 w-5 text-loss" />
              )}
              <span className="text-sm text-muted-foreground uppercase tracking-wider">
                Total P&L
              </span>
            </div>
            <p
              className={`text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight ${
                isProfit ? "text-profit" : "text-loss"
              }`}
            >
              {isProfit ? "+" : ""}
              {formatUsd(result.totalPnlUsd)}
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              {result.totalTrades} trades across {result.tokens.length} tokens
            </p>
          </CardContent>
        </Card>
      </div>

      <StatCard
        icon={Target}
        label="Win Rate"
        value={`${(result.winRate * 100).toFixed(0)}%`}
        subValue={`${result.wins}W / ${result.losses}L`}
        color={result.winRate >= 0.5 ? "text-profit" : "text-loss"}
      />

      <StatCard
        icon={BarChart3}
        label="Total Trades"
        value={result.totalTrades.toString()}
        subValue={`${result.tokens.length} tokens`}
      />

      {result.biggestWin && (
        <StatCard
          icon={Trophy}
          label="Best Win"
          value={result.biggestWin.token}
          subValue={`${formatUsd(result.biggestWin.pnlUsd)} (${formatPercent(result.biggestWin.roi)})`}
          color="text-profit"
        />
      )}

      {result.biggestLoss && (
        <StatCard
          icon={Skull}
          label="Worst Loss"
          value={result.biggestLoss.token}
          subValue={`${formatUsd(result.biggestLoss.pnlUsd)} (${formatPercent(result.biggestLoss.roi)})`}
          color="text-loss"
        />
      )}

      <StatCard
        icon={isProfit ? TrendingUp : TrendingDown}
        label="SOL Flow"
        value={`${result.solSpent.toFixed(2)} → ${result.solReceived.toFixed(2)}`}
        subValue={`Net: ${(result.solReceived - result.solSpent).toFixed(2)} SOL`}
        color={
          result.solReceived > result.solSpent
            ? "text-profit"
            : "text-loss"
        }
      />
    </div>
  );
}
