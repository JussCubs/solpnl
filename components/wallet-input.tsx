"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isValidSolanaAddress } from "@/lib/utils";
import { Search, Loader2 } from "lucide-react";

interface WalletInputProps {
  size?: "default" | "large";
  onSubmit?: (wallet: string) => void;
  isLoading?: boolean;
}

export function WalletInput({
  size = "default",
  onSubmit,
  isLoading = false,
}: WalletInputProps) {
  const [wallet, setWallet] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmed = wallet.trim();
    if (!trimmed) {
      setError("Please enter a wallet address");
      return;
    }

    if (!isValidSolanaAddress(trimmed)) {
      setError("Invalid Solana wallet address");
      return;
    }

    if (onSubmit) {
      onSubmit(trimmed);
    } else {
      router.push(`/wallet/${trimmed}`);
    }
  };

  const isLarge = size === "large";

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
      <div
        className={`flex gap-2 ${
          isLarge ? "flex-col sm:flex-row" : "flex-row"
        }`}
      >
        <div className="relative flex-1">
          <Search
            className={`absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground ${
              isLarge ? "h-5 w-5" : "h-4 w-4"
            }`}
          />
          <Input
            value={wallet}
            onChange={(e) => {
              setWallet(e.target.value);
              setError("");
            }}
            placeholder="Paste Solana wallet address..."
            className={`${
              isLarge
                ? "h-14 pl-11 pr-4 text-lg rounded-xl bg-card/50 backdrop-blur-sm border-white/10 focus:border-primary/50"
                : "h-10 pl-9 pr-4"
            } ${error ? "border-red-500" : ""}`}
            disabled={isLoading}
          />
        </div>
        <Button
          type="submit"
          variant="glow"
          size={isLarge ? "xl" : "default"}
          disabled={isLoading}
          className={isLarge ? "sm:w-auto w-full" : ""}
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            "Analyze"
          )}
        </Button>
      </div>
      {error && (
        <p className="text-red-400 text-sm mt-2 pl-1">{error}</p>
      )}
    </form>
  );
}
