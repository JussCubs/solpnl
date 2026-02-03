import { create } from "zustand";
import { AnalysisResult } from "@/lib/types";

type Period = "7d" | "30d" | "90d" | "all";

interface AnalysisState {
  // State
  wallet: string;
  period: Period;
  result: AnalysisResult | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setWallet: (wallet: string) => void;
  setPeriod: (period: Period) => void;
  analyze: (wallet: string, period: Period) => Promise<void>;
  reset: () => void;
}

export const useAnalysisStore = create<AnalysisState>((set, get) => ({
  wallet: "",
  period: "30d",
  result: null,
  isLoading: false,
  error: null,

  setWallet: (wallet) => set({ wallet }),

  setPeriod: (period) => {
    set({ period });
    const { wallet } = get();
    if (wallet) {
      get().analyze(wallet, period);
    }
  },

  analyze: async (wallet, period) => {
    set({ isLoading: true, error: null, wallet, period });

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wallet, period }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Analysis failed");
      }

      set({ result: data, isLoading: false });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong";
      set({ error: message, isLoading: false });
    }
  },

  reset: () =>
    set({
      wallet: "",
      result: null,
      isLoading: false,
      error: null,
    }),
}));
