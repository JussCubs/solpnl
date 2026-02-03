import type { Metadata } from "next";

type Props = {
  params: { address: string };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const address = params.address;
  const shortAddr = `${address.slice(0, 4)}...${address.slice(-4)}`;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://solpnl.xyz";

  return {
    title: `${shortAddr} — SolPnL Trench Card`,
    description: `Trading P&L analysis for Solana wallet ${shortAddr}. Check win rate, biggest wins, and total P&L.`,
    openGraph: {
      title: `${shortAddr} — SolPnL Trench Card`,
      description: `Trading P&L analysis for Solana wallet ${shortAddr}`,
      images: [
        {
          url: `${appUrl}/api/og/${address}`,
          width: 1200,
          height: 630,
          alt: `Trench Card for ${shortAddr}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${shortAddr} — SolPnL Trench Card`,
      description: `Trading P&L analysis for Solana wallet ${shortAddr}`,
      images: [`${appUrl}/api/og/${address}`],
    },
  };
}

export default function WalletLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
