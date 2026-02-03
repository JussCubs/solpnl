import { ParsedSwap, TokenTrade, TokenPnL, AnalysisResult } from "./types";
import { fetchTokenPrices, getSolPrice } from "./jupiter";
import { fetchTokenMetadata } from "./helius";

const SOL_MINT = "So11111111111111111111111111111111111111112";

interface CostBasisLot {
  amount: number;
  pricePerToken: number; // in SOL
}

/**
 * Calculate P&L for all tokens using FIFO cost basis method.
 *
 * For each token:
 * - Track buys as cost basis lots (FIFO queue)
 * - When selling, match against oldest lots first
 * - Realized P&L = sell proceeds - cost basis of sold tokens
 * - Unrealized P&L = (current price - avg remaining cost) × remaining amount
 */
export async function calculatePnL(
  swaps: ParsedSwap[],
  walletAddress: string,
  period: string
): Promise<AnalysisResult> {
  // Group trades by token (non-SOL side)
  const tokenTradesMap = new Map<string, TokenTrade[]>();

  let totalSolSpent = 0;
  let totalSolReceived = 0;

  for (const swap of swaps) {
    // Determine which is the token and which is SOL
    const isBuy = swap.tokenIn.isSOL && !swap.tokenOut.isSOL;
    const isSell = !swap.tokenIn.isSOL && swap.tokenOut.isSOL;

    if (isBuy) {
      // Buying token with SOL
      const mint = swap.tokenOut.mint;
      const solAmount = swap.tokenIn.amount;
      const tokenAmount = swap.tokenOut.amount;
      const pricePerToken = tokenAmount > 0 ? solAmount / tokenAmount : 0;

      totalSolSpent += solAmount;

      const trades = tokenTradesMap.get(mint) || [];
      trades.push({
        timestamp: swap.timestamp,
        type: "buy",
        tokenAmount,
        solAmount,
        pricePerToken,
        signature: swap.signature,
      });
      tokenTradesMap.set(mint, trades);
    } else if (isSell) {
      // Selling token for SOL
      const mint = swap.tokenIn.mint;
      const tokenAmount = swap.tokenIn.amount;
      const solAmount = swap.tokenOut.amount;
      const pricePerToken = tokenAmount > 0 ? solAmount / tokenAmount : 0;

      totalSolReceived += solAmount;

      const trades = tokenTradesMap.get(mint) || [];
      trades.push({
        timestamp: swap.timestamp,
        type: "sell",
        tokenAmount,
        solAmount,
        pricePerToken,
        signature: swap.signature,
      });
      tokenTradesMap.set(mint, trades);
    } else if (!swap.tokenIn.isSOL && !swap.tokenOut.isSOL) {
      // Token → Token swap (treat as sell of tokenIn + buy of tokenOut, priced via ratio)
      // For simplicity, we skip these in P&L as we can't accurately price without SOL leg
      // They represent a minority of trades
    }
  }

  // Get all unique mints
  const allMints = Array.from(tokenTradesMap.keys());

  // Fetch current prices and metadata in parallel
  const [currentPrices, solPrice, metadata] = await Promise.all([
    fetchTokenPrices(allMints),
    getSolPrice(),
    fetchTokenMetadata(allMints),
  ]);

  // Calculate P&L for each token using FIFO
  const tokenPnLs: TokenPnL[] = [];

  for (const [mint, trades] of tokenTradesMap) {
    // Sort trades by timestamp (oldest first for FIFO)
    trades.sort((a, b) => a.timestamp - b.timestamp);

    const costBasisLots: CostBasisLot[] = [];
    let totalBought = 0;
    let totalSold = 0;
    let realizedPnlSol = 0;
    let totalBuyCostSol = 0;

    for (const trade of trades) {
      if (trade.type === "buy") {
        costBasisLots.push({
          amount: trade.tokenAmount,
          pricePerToken: trade.pricePerToken,
        });
        totalBought += trade.tokenAmount;
        totalBuyCostSol += trade.solAmount;
      } else {
        // Sell — match against FIFO lots
        let remainingToSell = trade.tokenAmount;
        let costBasis = 0;

        while (remainingToSell > 0 && costBasisLots.length > 0) {
          const lot = costBasisLots[0];
          const sellFromLot = Math.min(remainingToSell, lot.amount);

          costBasis += sellFromLot * lot.pricePerToken;
          lot.amount -= sellFromLot;
          remainingToSell -= sellFromLot;

          if (lot.amount <= 0.000001) {
            costBasisLots.shift();
          }
        }

        // If we sold more than we bought (possible with airdrops etc.), cost basis is 0
        const proceeds = trade.solAmount;
        realizedPnlSol += proceeds - costBasis;
        totalSold += trade.tokenAmount;
      }
    }

    // Remaining tokens and their cost basis
    const remaining = costBasisLots.reduce((sum, lot) => sum + lot.amount, 0);
    const remainingCostSol = costBasisLots.reduce(
      (sum, lot) => sum + lot.amount * lot.pricePerToken,
      0
    );

    // Current price
    const currentPriceUsd = currentPrices.get(mint) || 0;
    const currentPriceSol = solPrice > 0 ? currentPriceUsd / solPrice : 0;

    // Unrealized P&L
    const unrealizedPnlSol = remaining * currentPriceSol - remainingCostSol;

    // Convert to USD
    const realizedPnlUsd = realizedPnlSol * solPrice;
    const unrealizedPnlUsd = unrealizedPnlSol * solPrice;

    // Average prices
    const avgBuyPrice =
      totalBought > 0 ? totalBuyCostSol / totalBought : 0;
    const totalSellProceedsSol = trades
      .filter((t) => t.type === "sell")
      .reduce((sum, t) => sum + t.solAmount, 0);
    const avgSellPrice =
      totalSold > 0 ? totalSellProceedsSol / totalSold : 0;

    // ROI
    const totalCostSol = totalBuyCostSol;
    const roi =
      totalCostSol > 0
        ? (realizedPnlSol + unrealizedPnlSol) / totalCostSol
        : 0;

    const meta = metadata.get(mint) || {
      symbol: mint.slice(0, 6).toUpperCase(),
      name: mint.slice(0, 8),
    };

    tokenPnLs.push({
      mint,
      symbol: meta.symbol,
      name: meta.name,
      totalBought,
      totalSold,
      remaining,
      avgBuyPrice,
      avgSellPrice,
      currentPrice: currentPriceUsd,
      realizedPnlSol,
      unrealizedPnlSol,
      realizedPnlUsd,
      unrealizedPnlUsd,
      totalPnlUsd: realizedPnlUsd + unrealizedPnlUsd,
      roi,
      tradeCount: trades.length,
      trades,
    });
  }

  // Sort by total P&L descending
  tokenPnLs.sort((a, b) => b.totalPnlUsd - a.totalPnlUsd);

  // Aggregate stats
  const totalPnlUsd = tokenPnLs.reduce((sum, t) => sum + t.totalPnlUsd, 0);
  const wins = tokenPnLs.filter((t) => t.totalPnlUsd > 0).length;
  const losses = tokenPnLs.filter((t) => t.totalPnlUsd <= 0).length;
  const totalTrades = tokenPnLs.reduce((sum, t) => sum + t.tradeCount, 0);
  const winRate = tokenPnLs.length > 0 ? wins / tokenPnLs.length : 0;

  // Biggest win/loss
  const biggestWin =
    tokenPnLs.length > 0 && tokenPnLs[0].totalPnlUsd > 0
      ? {
          token: tokenPnLs[0].symbol,
          mint: tokenPnLs[0].mint,
          pnlUsd: tokenPnLs[0].totalPnlUsd,
          roi: tokenPnLs[0].roi,
        }
      : null;

  const worstToken = tokenPnLs[tokenPnLs.length - 1];
  const biggestLoss =
    worstToken && worstToken.totalPnlUsd < 0
      ? {
          token: worstToken.symbol,
          mint: worstToken.mint,
          pnlUsd: worstToken.totalPnlUsd,
          roi: worstToken.roi,
        }
      : null;

  return {
    wallet: walletAddress,
    period,
    totalPnlUsd,
    winRate,
    totalTrades,
    wins,
    losses,
    biggestWin,
    biggestLoss,
    tokens: tokenPnLs,
    solSpent: totalSolSpent,
    solReceived: totalSolReceived,
    analyzedAt: new Date().toISOString(),
  };
}
