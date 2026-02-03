import {
  HeliusTransaction,
  HeliusTokenTransfer,
  HeliusNativeTransfer,
} from "./types";

const SOLANA_RPC = "https://api.mainnet-beta.solana.com";

// Known DEX program IDs for swap detection
const DEX_PROGRAMS: Record<string, string> = {
  JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4: "JUPITER",
  JUP4Fb2cqiRUcaTHdrPC8h2gNsA2ETXiPDD33WcGuJB: "JUPITER",
  JUP2jxvXaqu7NQY1GmNF4m1vodw12LVXYxbFL2uJvfo: "JUPITER",
  JUP3c2Uh3WA4Ng34tw6kPd2G4C5BB21Xo36Je1s32Ph: "JUPITER",
  "675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8": "RAYDIUM",
  CAMMCzo5YL8w4VFF8KVHrK22GGUsp5VTaW7grrKgrWqK: "RAYDIUM",
  routeUGWgWzqBWFcrCfv8tritsqukccJPu3q5GPP3xS: "RAYDIUM",
  whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc: "ORCA",
  "9W959DqEETiGZocYWCQPaJ6sBmUzgfxXfqGeTEdp3aQP": "ORCA",
  PhoeNiXZ8ByJGLkxNfZRnkUfjvmuYqLR89jjFHGqdXY: "PHOENIX",
  srmqPvymJeFKQ4zGQed1GFppgkRHL9kaELCbyksJtPX: "OPENBOOK",
  opnb2LAfJYbRMAHHvqjCwQxanZn7ReEHp1k81EohpZb: "OPENBOOK",
  LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo: "METEORA",
  Eo7WjKq67rjJQSZxS6z3YkapzY3eMj6Xy8X5EQVn5UaB: "METEORA",
};

// ─── Low-level RPC helpers ───────────────────────────────────────────

async function rpcCall(method: string, params: unknown[]): Promise<unknown> {
  const res = await fetch(SOLANA_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`Solana RPC HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(`Solana RPC: ${data.error.message}`);
  return data.result;
}

async function rpcBatchCall(
  calls: Array<{ method: string; params: unknown[] }>
): Promise<unknown[]> {
  if (calls.length === 0) return [];
  const body = calls.map((c, i) => ({
    jsonrpc: "2.0",
    id: i,
    method: c.method,
    params: c.params,
  }));
  const res = await fetch(SOLANA_RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Solana RPC batch HTTP ${res.status}`);
  const results = (await res.json()) as Array<{
    id: number;
    result?: unknown;
    error?: { message: string };
  }>;
  results.sort((a, b) => a.id - b.id);
  return results.map((r) => r.result ?? null);
}

// ─── Types for getParsedTransaction response ─────────────────────────

interface TokenBalanceEntry {
  accountIndex: number;
  mint: string;
  owner?: string;
  uiTokenAmount: {
    amount: string;
    decimals: number;
    uiAmount: number | null;
    uiAmountString: string;
  };
}

interface ParsedTxResult {
  blockTime: number | null;
  meta: {
    fee: number;
    preBalances: number[];
    postBalances: number[];
    preTokenBalances: TokenBalanceEntry[];
    postTokenBalances: TokenBalanceEntry[];
    innerInstructions?: Array<{
      instructions: Array<{ programId: string }>;
    }>;
    logMessages?: string[];
    err: unknown;
  } | null;
  transaction: {
    message: {
      accountKeys: Array<{ pubkey: string } | string>;
      instructions: Array<{ programId: string | { toString(): string } }>;
    };
    signatures: string[];
  };
}

// ─── Signature fetching ──────────────────────────────────────────────

interface SigInfo {
  signature: string;
  blockTime: number | null;
  err: unknown;
}

async function getSignatures(
  wallet: string,
  options: { startTime?: number; limit?: number }
): Promise<SigInfo[]> {
  const all: SigInfo[] = [];
  let before: string | undefined;
  const max = options.limit || 1000;

  while (all.length < max) {
    const params: Record<string, unknown> = {
      limit: Math.min(1000, max - all.length),
    };
    if (before) params.before = before;

    const result = (await rpcCall("getSignaturesForAddress", [
      wallet,
      params,
    ])) as SigInfo[];

    if (!result || result.length === 0) break;

    for (const sig of result) {
      if (options.startTime && sig.blockTime) {
        if (sig.blockTime * 1000 < options.startTime) return all;
      }
      if (!sig.err) all.push(sig);
    }

    if (result.length < 1000) break;
    before = result[result.length - 1].signature;
    await delay(250);
  }

  return all;
}

// ─── Transaction → HeliusTransaction conversion ─────────────────────

function extractAccountKeys(tx: ParsedTxResult): string[] {
  return tx.transaction.message.accountKeys.map((k) =>
    typeof k === "string" ? k : k.pubkey
  );
}

function detectDex(tx: ParsedTxResult): string | null {
  // Check main instructions
  for (const ix of tx.transaction.message.instructions) {
    const pid =
      typeof ix.programId === "string"
        ? ix.programId
        : ix.programId.toString();
    if (DEX_PROGRAMS[pid]) return DEX_PROGRAMS[pid];
  }
  // Check inner instructions
  for (const inner of tx.meta?.innerInstructions || []) {
    for (const ix of inner.instructions || []) {
      const pid =
        typeof ix.programId === "string"
          ? ix.programId
          : String(ix.programId);
      if (DEX_PROGRAMS[pid]) return DEX_PROGRAMS[pid];
    }
  }
  // Check log messages as last resort
  for (const log of tx.meta?.logMessages || []) {
    for (const [pid, dex] of Object.entries(DEX_PROGRAMS)) {
      if (log.includes(pid)) return dex;
    }
  }
  return null;
}

function convertToHelius(
  tx: ParsedTxResult,
  wallet: string
): HeliusTransaction | null {
  if (!tx.meta || tx.meta.err) return null;

  const dex = detectDex(tx);
  if (!dex) return null; // Not a DEX swap

  const keys = extractAccountKeys(tx);
  const walletIdx = keys.indexOf(wallet);

  // ── Token transfers from balance diffs ──
  const preMap = new Map<number, TokenBalanceEntry>();
  const postMap = new Map<number, TokenBalanceEntry>();
  for (const b of tx.meta.preTokenBalances || []) preMap.set(b.accountIndex, b);
  for (const b of tx.meta.postTokenBalances || [])
    postMap.set(b.accountIndex, b);

  const tokenTransfers: HeliusTokenTransfer[] = [];
  const indices = new Set([...preMap.keys(), ...postMap.keys()]);

  for (const idx of indices) {
    const pre = preMap.get(idx);
    const post = postMap.get(idx);

    const preAmt = pre ? Number(pre.uiTokenAmount.amount) : 0;
    const postAmt = post ? Number(post.uiTokenAmount.amount) : 0;
    const delta = postAmt - preAmt;
    if (delta === 0) continue;

    const mint = (post?.mint || pre?.mint)!;
    const owner = post?.owner || pre?.owner || "";
    const decimals =
      post?.uiTokenAmount.decimals ?? pre?.uiTokenAmount.decimals ?? 0;
    const amount = Math.abs(delta) / Math.pow(10, decimals);

    // Only care about the wallet's token accounts
    if (owner !== wallet) continue;

    if (delta > 0) {
      tokenTransfers.push({
        fromUserAccount: "unknown",
        toUserAccount: wallet,
        fromTokenAccount: "",
        toTokenAccount: keys[idx] || "",
        tokenAmount: amount,
        mint,
        tokenStandard: "Fungible",
      });
    } else {
      tokenTransfers.push({
        fromUserAccount: wallet,
        toUserAccount: "unknown",
        fromTokenAccount: keys[idx] || "",
        toTokenAccount: "",
        tokenAmount: amount,
        mint,
        tokenStandard: "Fungible",
      });
    }
  }

  // ── Native SOL transfer (net change excl. fee) ──
  const nativeTransfers: HeliusNativeTransfer[] = [];
  if (walletIdx >= 0) {
    const preSol = tx.meta.preBalances[walletIdx] || 0;
    const postSol = tx.meta.postBalances[walletIdx] || 0;
    // Add fee back so the swap amount is clean
    const solDelta = postSol - preSol + tx.meta.fee;

    if (solDelta > 10_000) {
      // received SOL (ignore dust)
      nativeTransfers.push({
        fromUserAccount: "unknown",
        toUserAccount: wallet,
        amount: solDelta,
      });
    } else if (solDelta < -10_000) {
      nativeTransfers.push({
        fromUserAccount: wallet,
        toUserAccount: "unknown",
        amount: Math.abs(solDelta),
      });
    }
  }

  if (tokenTransfers.length === 0 && nativeTransfers.length === 0) return null;

  return {
    signature: tx.transaction.signatures[0],
    description: "",
    type: "SWAP",
    source: dex,
    fee: tx.meta.fee,
    feePayer: keys[0] || "",
    timestamp: tx.blockTime || 0,
    tokenTransfers,
    nativeTransfers,
    events: {},
  };
}

// ─── Public API ──────────────────────────────────────────────────────

/**
 * Fetch wallet transactions using the free public Solana RPC.
 * Slower than Helius but requires no API key.
 */
export async function fetchWalletTransactionsViaSolanaRpc(
  walletAddress: string,
  options: {
    type?: string;
    startTime?: number;
    limit?: number;
  } = {}
): Promise<HeliusTransaction[]> {
  console.log(
    `[Solana RPC Fallback] Fetching transactions for ${walletAddress}`
  );

  const sigs = await getSignatures(walletAddress, {
    startTime: options.startTime,
    limit: options.limit || 1000,
  });

  console.log(`[Solana RPC Fallback] Got ${sigs.length} signatures`);
  if (sigs.length === 0) return [];

  const BATCH = 10;
  const results: HeliusTransaction[] = [];

  for (let i = 0; i < sigs.length; i += BATCH) {
    const batch = sigs.slice(i, i + BATCH);
    const calls = batch.map((s) => ({
      method: "getParsedTransaction" as const,
      params: [s.signature, { maxSupportedTransactionVersion: 0 }],
    }));

    try {
      const txResults = await rpcBatchCall(calls);
      for (const raw of txResults) {
        if (!raw) continue;
        const converted = convertToHelius(raw as ParsedTxResult, walletAddress);
        if (!converted) continue;
        if (options.type && converted.type !== options.type) continue;
        results.push(converted);
      }
    } catch (err) {
      console.error(`[Solana RPC Fallback] Batch ${i} error:`, err);
    }

    // Rate-limit: public RPC allows ~40 req / 10s
    if (i + BATCH < sigs.length) await delay(300);
  }

  console.log(
    `[Solana RPC Fallback] Found ${results.length} swap transactions`
  );
  return results;
}

/**
 * Minimal token metadata fallback (no API key needed).
 * Returns truncated mint addresses as symbol/name.
 */
export async function fetchTokenMetadataFallback(
  mints: string[]
): Promise<Map<string, { symbol: string; name: string }>> {
  const map = new Map<string, { symbol: string; name: string }>();
  for (const mint of mints) {
    map.set(mint, {
      symbol: mint.slice(0, 6).toUpperCase(),
      name: mint.slice(0, 8),
    });
  }
  return map;
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
