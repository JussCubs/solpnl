import { NextRequest, NextResponse } from "next/server";
import { fetchWalletTransactions } from "@/lib/helius";
import { parseSwapTransactions } from "@/lib/parser";
import { calculatePnL } from "@/lib/pnl";
import { checkRateLimit } from "@/lib/rate-limit";
import { isValidSolanaAddress, getPeriodStartTime } from "@/lib/utils";

export const maxDuration = 60; // Allow up to 60s for large wallets

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    const rateLimit = checkRateLimit(ip);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "Rate limit exceeded. Free tier allows 5 lookups per day.",
          resetAt: new Date(rateLimit.resetAt).toISOString(),
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": rateLimit.resetAt.toString(),
          },
        }
      );
    }

    const body = await request.json();
    const { wallet, period = "30d" } = body;

    if (!wallet || !isValidSolanaAddress(wallet)) {
      return NextResponse.json(
        { error: "Invalid Solana wallet address" },
        { status: 400 }
      );
    }

    const validPeriods = ["7d", "30d", "90d", "all"];
    if (!validPeriods.includes(period)) {
      return NextResponse.json(
        { error: "Invalid period. Use: 7d, 30d, 90d, or all" },
        { status: 400 }
      );
    }

    // Fetch transactions
    const startTime = getPeriodStartTime(period);
    const transactions = await fetchWalletTransactions(wallet, {
      type: "SWAP",
      startTime: startTime > 0 ? startTime : undefined,
    });

    if (transactions.length === 0) {
      return NextResponse.json({
        wallet,
        period,
        totalPnlUsd: 0,
        winRate: 0,
        totalTrades: 0,
        wins: 0,
        losses: 0,
        biggestWin: null,
        biggestLoss: null,
        tokens: [],
        solSpent: 0,
        solReceived: 0,
        analyzedAt: new Date().toISOString(),
      });
    }

    // Parse swaps (handles multi-hop routing correctly)
    const swaps = parseSwapTransactions(transactions, wallet);

    // Calculate P&L with FIFO cost basis
    const result = await calculatePnL(swaps, wallet, period);

    return NextResponse.json(result, {
      headers: {
        "X-RateLimit-Remaining": rateLimit.remaining.toString(),
        "Cache-Control": "s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    console.error("Analysis error:", error);
    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
