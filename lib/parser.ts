import { HeliusTransaction, ParsedSwap } from "./types";

const SOL_MINT = "So11111111111111111111111111111111111111112";
const WSOL_MINT = "So11111111111111111111111111111111111111112";
const LAMPORTS_PER_SOL = 1_000_000_000;

/**
 * Parse Helius enhanced transactions into clean swap objects.
 * 
 * Key design decision: We use Helius's `events.swap` field which gives us
 * the NET outer swap result — this correctly handles Jupiter/Raydium multi-hop
 * routing without counting intermediate hops as separate trades.
 * 
 * For example, a Jupiter swap SOL → USDC → BONK will show as:
 * - Input: SOL
 * - Output: BONK
 * (USDC intermediate hop is NOT counted as a separate trade)
 */
export function parseSwapTransactions(
  transactions: HeliusTransaction[],
  walletAddress: string
): ParsedSwap[] {
  const swaps: ParsedSwap[] = [];

  for (const tx of transactions) {
    // Only process SWAP type transactions
    if (tx.type !== "SWAP") continue;

    const parsed = parseSwapEvent(tx, walletAddress);
    if (parsed) {
      swaps.push(parsed);
    }
  }

  return swaps;
}

function parseSwapEvent(
  tx: HeliusTransaction,
  walletAddress: string
): ParsedSwap | null {
  const swapEvent = tx.events?.swap;

  // Strategy 1: Use the swap event (most accurate for multi-hop)
  if (swapEvent) {
    return parseFromSwapEvent(tx, swapEvent, walletAddress);
  }

  // Strategy 2: Fall back to token transfers analysis
  return parseFromTokenTransfers(tx, walletAddress);
}

function parseFromSwapEvent(
  tx: HeliusTransaction,
  swapEvent: HeliusTransaction["events"]["swap"],
  _walletAddress: string
): ParsedSwap | null {
  if (!swapEvent) return null;

  let tokenInMint: string | null = null;
  let tokenInAmount = 0;
  let tokenInIsSOL = false;

  let tokenOutMint: string | null = null;
  let tokenOutAmount = 0;
  let tokenOutIsSOL = false;

  // Check native (SOL) input
  if (swapEvent.nativeInput && Number(swapEvent.nativeInput.amount) > 0) {
    tokenInMint = SOL_MINT;
    tokenInAmount = Number(swapEvent.nativeInput.amount) / LAMPORTS_PER_SOL;
    tokenInIsSOL = true;
  }

  // Check token inputs
  if (swapEvent.tokenInputs && swapEvent.tokenInputs.length > 0) {
    const input = swapEvent.tokenInputs[0];
    if (!tokenInMint) {
      tokenInMint = input.mint;
      tokenInAmount =
        Number(input.rawTokenAmount.tokenAmount) /
        Math.pow(10, input.rawTokenAmount.decimals);
      tokenInIsSOL = input.mint === SOL_MINT || input.mint === WSOL_MINT;
    }
  }

  // Check native (SOL) output
  if (swapEvent.nativeOutput && Number(swapEvent.nativeOutput.amount) > 0) {
    tokenOutMint = SOL_MINT;
    tokenOutAmount = Number(swapEvent.nativeOutput.amount) / LAMPORTS_PER_SOL;
    tokenOutIsSOL = true;
  }

  // Check token outputs
  if (swapEvent.tokenOutputs && swapEvent.tokenOutputs.length > 0) {
    const output = swapEvent.tokenOutputs[0];
    if (!tokenOutMint) {
      tokenOutMint = output.mint;
      tokenOutAmount =
        Number(output.rawTokenAmount.tokenAmount) /
        Math.pow(10, output.rawTokenAmount.decimals);
      tokenOutIsSOL = output.mint === SOL_MINT || output.mint === WSOL_MINT;
    }
  }

  // Need both sides of the swap
  if (!tokenInMint || !tokenOutMint) return null;
  if (tokenInAmount === 0 && tokenOutAmount === 0) return null;

  return {
    signature: tx.signature,
    timestamp: tx.timestamp,
    source: tx.source || "UNKNOWN",
    tokenIn: {
      mint: tokenInMint,
      amount: tokenInAmount,
      isSOL: tokenInIsSOL,
    },
    tokenOut: {
      mint: tokenOutMint,
      amount: tokenOutAmount,
      isSOL: tokenOutIsSOL,
    },
    fee: tx.fee / LAMPORTS_PER_SOL,
  };
}

function parseFromTokenTransfers(
  tx: HeliusTransaction,
  walletAddress: string
): ParsedSwap | null {
  const sent: Array<{ mint: string; amount: number; isSOL: boolean }> = [];
  const received: Array<{ mint: string; amount: number; isSOL: boolean }> = [];

  // Analyze token transfers
  for (const transfer of tx.tokenTransfers || []) {
    if (transfer.fromUserAccount === walletAddress && transfer.tokenAmount > 0) {
      sent.push({
        mint: transfer.mint,
        amount: transfer.tokenAmount,
        isSOL: transfer.mint === SOL_MINT || transfer.mint === WSOL_MINT,
      });
    }
    if (transfer.toUserAccount === walletAddress && transfer.tokenAmount > 0) {
      received.push({
        mint: transfer.mint,
        amount: transfer.tokenAmount,
        isSOL: transfer.mint === SOL_MINT || transfer.mint === WSOL_MINT,
      });
    }
  }

  // Analyze native SOL transfers
  let solSent = 0;
  let solReceived = 0;
  for (const transfer of tx.nativeTransfers || []) {
    if (transfer.fromUserAccount === walletAddress) {
      solSent += transfer.amount;
    }
    if (transfer.toUserAccount === walletAddress) {
      solReceived += transfer.amount;
    }
  }

  // Net SOL movement (exclude fees for cleaner swap detection)
  const netSolSent = (solSent - solReceived) / LAMPORTS_PER_SOL - tx.fee / LAMPORTS_PER_SOL;

  // Determine the swap pair
  // Case 1: SOL → Token (buying a token)
  if (netSolSent > 0.001 && received.length > 0) {
    const tokenOut = received.find((r) => !r.isSOL) || received[0];
    return {
      signature: tx.signature,
      timestamp: tx.timestamp,
      source: tx.source || "UNKNOWN",
      tokenIn: {
        mint: SOL_MINT,
        amount: netSolSent,
        isSOL: true,
      },
      tokenOut: {
        mint: tokenOut.mint,
        amount: tokenOut.amount,
        isSOL: tokenOut.isSOL,
      },
      fee: tx.fee / LAMPORTS_PER_SOL,
    };
  }

  // Case 2: Token → SOL (selling a token)
  if (netSolSent < -0.001 && sent.length > 0) {
    const tokenIn = sent.find((s) => !s.isSOL) || sent[0];
    return {
      signature: tx.signature,
      timestamp: tx.timestamp,
      source: tx.source || "UNKNOWN",
      tokenIn: {
        mint: tokenIn.mint,
        amount: tokenIn.amount,
        isSOL: tokenIn.isSOL,
      },
      tokenOut: {
        mint: SOL_MINT,
        amount: Math.abs(netSolSent),
        isSOL: true,
      },
      fee: tx.fee / LAMPORTS_PER_SOL,
    };
  }

  // Case 3: Token → Token (less common, but possible)
  if (sent.length > 0 && received.length > 0) {
    const tokenIn = sent[0];
    const tokenOut = received.find((r) => r.mint !== tokenIn.mint) || received[0];
    if (tokenIn.mint !== tokenOut.mint) {
      return {
        signature: tx.signature,
        timestamp: tx.timestamp,
        source: tx.source || "UNKNOWN",
        tokenIn: {
          mint: tokenIn.mint,
          amount: tokenIn.amount,
          isSOL: tokenIn.isSOL,
        },
        tokenOut: {
          mint: tokenOut.mint,
          amount: tokenOut.amount,
          isSOL: tokenOut.isSOL,
        },
        fee: tx.fee / LAMPORTS_PER_SOL,
      };
    }
  }

  return null;
}
