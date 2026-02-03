"use client";

import { useState } from "react";
import { TokenPnL } from "@/lib/types";
import { formatUsd, formatPercent, shortenAddress } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUpDown, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";

interface TokenTableProps {
  tokens: TokenPnL[];
}

type SortKey = "totalPnlUsd" | "roi" | "tradeCount" | "symbol";
type SortDir = "asc" | "desc";

export function TokenTable({ tokens }: TokenTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("totalPnlUsd");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === "desc" ? "asc" : "desc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const toggleExpand = (mint: string) => {
    const next = new Set(expanded);
    if (next.has(mint)) {
      next.delete(mint);
    } else {
      next.add(mint);
    }
    setExpanded(next);
  };

  const sorted = [...tokens].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case "totalPnlUsd":
        cmp = a.totalPnlUsd - b.totalPnlUsd;
        break;
      case "roi":
        cmp = a.roi - b.roi;
        break;
      case "tradeCount":
        cmp = a.tradeCount - b.tradeCount;
        break;
      case "symbol":
        cmp = a.symbol.localeCompare(b.symbol);
        break;
    }
    return sortDir === "desc" ? -cmp : cmp;
  });

  if (tokens.length === 0) {
    return (
      <Card className="glass-card">
        <CardContent className="p-8 text-center text-muted-foreground">
          No token trades found in this period.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          Token Breakdown
          <Badge variant="outline" className="font-normal">
            {tokens.length} tokens
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/50">
                <th className="text-left p-4 text-xs text-muted-foreground uppercase tracking-wider">
                  <button
                    onClick={() => handleSort("symbol")}
                    className="flex items-center gap-1 hover:text-foreground transition-colors"
                  >
                    Token
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-right p-4 text-xs text-muted-foreground uppercase tracking-wider">
                  <button
                    onClick={() => handleSort("totalPnlUsd")}
                    className="flex items-center gap-1 ml-auto hover:text-foreground transition-colors"
                  >
                    P&L
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-right p-4 text-xs text-muted-foreground uppercase tracking-wider">
                  <button
                    onClick={() => handleSort("roi")}
                    className="flex items-center gap-1 ml-auto hover:text-foreground transition-colors"
                  >
                    ROI
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-right p-4 text-xs text-muted-foreground uppercase tracking-wider">
                  Bought
                </th>
                <th className="text-right p-4 text-xs text-muted-foreground uppercase tracking-wider">
                  Sold
                </th>
                <th className="text-right p-4 text-xs text-muted-foreground uppercase tracking-wider">
                  Remaining
                </th>
                <th className="text-right p-4 text-xs text-muted-foreground uppercase tracking-wider">
                  <button
                    onClick={() => handleSort("tradeCount")}
                    className="flex items-center gap-1 ml-auto hover:text-foreground transition-colors"
                  >
                    Trades
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-right p-4 text-xs text-muted-foreground uppercase tracking-wider">
                  Links
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((token) => (
                <tr
                  key={token.mint}
                  className="border-b border-border/30 hover:bg-white/[0.02] transition-colors"
                >
                  <td className="p-4">
                    <div className="flex flex-col">
                      <span className="font-semibold">{token.symbol}</span>
                      <span className="text-xs text-muted-foreground">
                        {shortenAddress(token.mint, 6)}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <span
                      className={`font-semibold ${
                        token.totalPnlUsd >= 0 ? "text-profit" : "text-loss"
                      }`}
                    >
                      {token.totalPnlUsd >= 0 ? "+" : ""}
                      {formatUsd(token.totalPnlUsd)}
                    </span>
                    {token.unrealizedPnlUsd !== 0 && (
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {formatUsd(token.realizedPnlUsd)} realized
                      </div>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <Badge
                      variant={token.roi >= 0 ? "profit" : "loss"}
                    >
                      {formatPercent(token.roi)}
                    </Badge>
                  </td>
                  <td className="p-4 text-right text-sm">
                    {token.totalBought.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="p-4 text-right text-sm">
                    {token.totalSold.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="p-4 text-right text-sm">
                    {token.remaining > 0 ? (
                      <span className="text-yellow-400">
                        {token.remaining.toLocaleString(undefined, {
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="p-4 text-right text-sm">
                    {token.tradeCount}
                  </td>
                  <td className="p-4 text-right">
                    <a
                      href={`https://solscan.io/token/${token.mint}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground hover:text-foreground transition-colors inline-flex"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden divide-y divide-border/30">
          {sorted.map((token) => (
            <div key={token.mint} className="p-4">
              <button
                onClick={() => toggleExpand(token.mint)}
                className="w-full text-left"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div>
                      <div className="font-semibold">{token.symbol}</div>
                      <div className="text-xs text-muted-foreground">
                        {token.tradeCount} trades
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div
                        className={`font-semibold ${
                          token.totalPnlUsd >= 0
                            ? "text-profit"
                            : "text-loss"
                        }`}
                      >
                        {token.totalPnlUsd >= 0 ? "+" : ""}
                        {formatUsd(token.totalPnlUsd)}
                      </div>
                      <Badge
                        variant={token.roi >= 0 ? "profit" : "loss"}
                        className="text-xs"
                      >
                        {formatPercent(token.roi)}
                      </Badge>
                    </div>
                    {expanded.has(token.mint) ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                </div>
              </button>

              {expanded.has(token.mint) && (
                <div className="mt-3 pt-3 border-t border-border/30 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Bought:</span>{" "}
                    {token.totalBought.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </div>
                  <div>
                    <span className="text-muted-foreground">Sold:</span>{" "}
                    {token.totalSold.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </div>
                  <div>
                    <span className="text-muted-foreground">Remaining:</span>{" "}
                    {token.remaining > 0
                      ? token.remaining.toLocaleString(undefined, {
                          maximumFractionDigits: 2,
                        })
                      : "—"}
                  </div>
                  <div>
                    <span className="text-muted-foreground">Realized:</span>{" "}
                    <span
                      className={
                        token.realizedPnlUsd >= 0
                          ? "text-profit"
                          : "text-loss"
                      }
                    >
                      {formatUsd(token.realizedPnlUsd)}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <a
                      href={`https://solscan.io/token/${token.mint}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline inline-flex items-center gap-1"
                    >
                      View on Solscan
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
