// ── Helius API Types ──

export interface HeliusTokenTransfer {
  fromUserAccount: string;
  toUserAccount: string;
  fromTokenAccount: string;
  toTokenAccount: string;
  tokenAmount: number;
  mint: string;
  tokenStandard: string;
}

export interface HeliusNativeTransfer {
  fromUserAccount: string;
  toUserAccount: string;
  amount: number; // in lamports
}

export interface HeliusTransaction {
  signature: string;
  description: string;
  type: string;
  source: string;
  fee: number;
  feePayer: string;
  timestamp: number;
  tokenTransfers: HeliusTokenTransfer[];
  nativeTransfers: HeliusNativeTransfer[];
  events: {
    swap?: HeliusSwapEvent;
  };
}

export interface HeliusSwapEvent {
  nativeInput?: {
    account: string;
    amount: string;
  };
  nativeOutput?: {
    account: string;
    amount: string;
  };
  tokenInputs?: Array<{
    userAccount: string;
    tokenAccount: string;
    mint: string;
    rawTokenAmount: {
      tokenAmount: string;
      decimals: number;
    };
  }>;
  tokenOutputs?: Array<{
    userAccount: string;
    tokenAccount: string;
    mint: string;
    rawTokenAmount: {
      tokenAmount: string;
      decimals: number;
    };
  }>;
  tokenFees?: Array<{
    userAccount: string;
    tokenAccount: string;
    mint: string;
    rawTokenAmount: {
      tokenAmount: string;
      decimals: number;
    };
  }>;
  nativeFees?: Array<{
    account: string;
    amount: string;
  }>;
  innerSwaps?: Array<{
    tokenInputs?: Array<{
      userAccount: string;
      tokenAccount: string;
      mint: string;
      rawTokenAmount: {
        tokenAmount: string;
        decimals: number;
      };
    }>;
    tokenOutputs?: Array<{
      userAccount: string;
      tokenAccount: string;
      mint: string;
      rawTokenAmount: {
        tokenAmount: string;
        decimals: number;
      };
    }>;
    tokenFees?: Array<{
      userAccount: string;
      tokenAccount: string;
      mint: string;
      rawTokenAmount: {
        tokenAmount: string;
        decimals: number;
      };
    }>;
    nativeInput?: {
      account: string;
      amount: string;
    };
    nativeOutput?: {
      account: string;
      amount: string;
    };
    programInfo?: {
      source: string;
      account: string;
      programName: string;
      instructionName: string;
    };
  }>;
}

// ── Parsed Swap Types ──

export interface ParsedSwap {
  signature: string;
  timestamp: number;
  source: string; // DEX source: JUPITER, RAYDIUM, etc.
  tokenIn: {
    mint: string;
    amount: number;
    isSOL: boolean;
  };
  tokenOut: {
    mint: string;
    amount: number;
    isSOL: boolean;
  };
  fee: number; // in SOL
}

// ── P&L Types ──

export interface TokenTrade {
  timestamp: number;
  type: "buy" | "sell";
  tokenAmount: number;
  solAmount: number;
  pricePerToken: number; // in SOL
  signature: string;
}

export interface TokenPnL {
  mint: string;
  symbol: string;
  name: string;
  totalBought: number;
  totalSold: number;
  remaining: number;
  avgBuyPrice: number;
  avgSellPrice: number;
  currentPrice: number;
  realizedPnlSol: number;
  unrealizedPnlSol: number;
  realizedPnlUsd: number;
  unrealizedPnlUsd: number;
  totalPnlUsd: number;
  roi: number;
  tradeCount: number;
  trades: TokenTrade[];
}

export interface AnalysisResult {
  wallet: string;
  period: string;
  totalPnlUsd: number;
  winRate: number;
  totalTrades: number;
  wins: number;
  losses: number;
  biggestWin: {
    token: string;
    mint: string;
    pnlUsd: number;
    roi: number;
  } | null;
  biggestLoss: {
    token: string;
    mint: string;
    pnlUsd: number;
    roi: number;
  } | null;
  tokens: TokenPnL[];
  solSpent: number;
  solReceived: number;
  analyzedAt: string;
}

// ── Jupiter Price Types ──

export interface JupiterPriceData {
  [mint: string]: {
    id: string;
    type: string;
    price: string;
  };
}
