import { HeliusTransaction } from "./types";
import {
  fetchWalletTransactionsViaSolanaRpc,
  fetchTokenMetadataFallback,
} from "./solana-rpc";

const HELIUS_BASE_URL = "https://api.helius.xyz/v0";

function hasHeliusKey(): boolean {
  const key = process.env.HELIUS_API_KEY;
  return !!key && key !== "placeholder";
}

function getApiKey(): string {
  const key = process.env.HELIUS_API_KEY;
  if (!key || key === "placeholder") {
    throw new Error("HELIUS_API_KEY is not configured");
  }
  return key;
}

/**
 * Fetch enhanced transactions for a wallet address.
 * Uses Helius Enhanced Transactions API when available,
 * falls back to free public Solana RPC otherwise.
 */
export async function fetchWalletTransactions(
  walletAddress: string,
  options: {
    type?: string;
    startTime?: number;
    limit?: number;
  } = {}
): Promise<HeliusTransaction[]> {
  // ── Fallback to free public RPC if no Helius key ──
  if (!hasHeliusKey()) {
    console.log("[helius] No API key — using Solana RPC fallback");
    return fetchWalletTransactionsViaSolanaRpc(walletAddress, options);
  }

  const apiKey = getApiKey();
  const allTransactions: HeliusTransaction[] = [];
  let beforeSignature: string | undefined;
  const maxPages = 10; // Safety limit: 10 pages × 100 txs = 1000 txs max
  const perPage = 100;

  for (let page = 0; page < maxPages; page++) {
    const params = new URLSearchParams({
      "api-key": apiKey,
    });

    if (options.type) {
      params.set("type", options.type);
    }

    if (beforeSignature) {
      params.set("before", beforeSignature);
    }

    const url = `${HELIUS_BASE_URL}/addresses/${walletAddress}/transactions?${params.toString()}`;

    const response = await fetch(url, {
      headers: { "Content-Type": "application/json" },
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(
        `Helius API error ${response.status}: ${text}`
      );
    }

    const transactions: HeliusTransaction[] = await response.json();

    if (transactions.length === 0) break;

    // Filter by start time if provided
    for (const tx of transactions) {
      const txTime = tx.timestamp * 1000; // Helius timestamps are in seconds
      if (options.startTime && txTime < options.startTime) {
        return allTransactions; // We've gone past our time window
      }
      allTransactions.push(tx);
    }

    // If we got fewer than expected, we've reached the end
    if (transactions.length < perPage) break;

    // Set pagination cursor
    beforeSignature = transactions[transactions.length - 1].signature;

    // Small delay to respect rate limits
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return allTransactions;
}

/**
 * Fetch metadata for token mints using Helius DAS API.
 * Falls back to truncated mint addresses if no API key.
 */
export async function fetchTokenMetadata(
  mints: string[]
): Promise<Map<string, { symbol: string; name: string }>> {
  if (!hasHeliusKey()) {
    return fetchTokenMetadataFallback(mints);
  }

  const apiKey = getApiKey();
  const metadataMap = new Map<string, { symbol: string; name: string }>();

  if (mints.length === 0) return metadataMap;

  // Batch in groups of 100
  const batches = [];
  for (let i = 0; i < mints.length; i += 100) {
    batches.push(mints.slice(i, i + 100));
  }

  for (const batch of batches) {
    try {
      const response = await fetch(
        `https://mainnet.helius-rpc.com/?api-key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: "solpnl",
            method: "getAssetBatch",
            params: {
              ids: batch,
            },
          }),
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.result) {
          for (const asset of data.result) {
            if (asset && asset.id) {
              metadataMap.set(asset.id, {
                symbol:
                  asset.content?.metadata?.symbol ||
                  asset.id.slice(0, 6).toUpperCase(),
                name:
                  asset.content?.metadata?.name ||
                  asset.id.slice(0, 8),
              });
            }
          }
        }
      }
    } catch {
      // Silently continue — we'll use fallback names
    }

    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return metadataMap;
}
