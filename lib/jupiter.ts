const JUPITER_PRICE_API = "https://api.jup.ag/price/v2";

/**
 * Fetch current prices from Jupiter Price API v2 (free, no key needed)
 * Returns a map of mint → price in USD
 */
export async function fetchTokenPrices(
  mints: string[]
): Promise<Map<string, number>> {
  const priceMap = new Map<string, number>();

  if (mints.length === 0) return priceMap;

  // Jupiter API accepts up to 100 mints per request
  const batches: string[][] = [];
  for (let i = 0; i < mints.length; i += 100) {
    batches.push(mints.slice(i, i + 100));
  }

  for (const batch of batches) {
    try {
      const ids = batch.join(",");
      const response = await fetch(`${JUPITER_PRICE_API}?ids=${ids}`, {
        headers: { "Content-Type": "application/json" },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.data) {
          for (const [mint, info] of Object.entries(data.data)) {
            const priceData = info as { price?: string };
            if (priceData.price) {
              priceMap.set(mint, parseFloat(priceData.price));
            }
          }
        }
      }
    } catch {
      // Continue with partial prices
    }

    // Small delay between batches
    if (batches.length > 1) {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }

  return priceMap;
}

/**
 * Get current SOL price in USD
 */
export async function getSolPrice(): Promise<number> {
  const SOL_MINT = "So11111111111111111111111111111111111111112";
  const prices = await fetchTokenPrices([SOL_MINT]);
  return prices.get(SOL_MINT) || 0;
}
