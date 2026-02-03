import { ImageResponse } from "@vercel/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

function shortenAddr(addr: string) {
  return `${addr.slice(0, 4)}...${addr.slice(-4)}`;
}

function fmtUsd(v: number) {
  const abs = Math.abs(v);
  const sign = v >= 0 ? "+" : "-";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

function fmtPct(v: number) {
  return `${(v * 100).toFixed(0)}%`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { wallet: string } }
) {
  const { wallet } = params;
  const searchParams = request.nextUrl.searchParams;

  // Accept stats via query params (pre-computed by the share flow)
  const totalPnl = parseFloat(searchParams.get("pnl") || "0");
  const winRate = parseFloat(searchParams.get("wr") || "0");
  const wins = parseInt(searchParams.get("w") || "0");
  const trades = parseInt(searchParams.get("t") || "0");
  const bestWin = searchParams.get("bw") || "—";
  const bestWinPnl = searchParams.get("bwp") || "";
  const worstLoss = searchParams.get("wl") || "—";
  const worstLossPnl = searchParams.get("wlp") || "";
  const period = searchParams.get("p") || "30d";

  const isProfit = totalPnl >= 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          background: "linear-gradient(135deg, #0f0a1a 0%, #1a0e2e 30%, #0d1117 70%, #0a0e1a 100%)",
          fontFamily: "sans-serif",
          padding: "48px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Background decoration */}
        <div
          style={{
            position: "absolute",
            top: "-100px",
            right: "-100px",
            width: "400px",
            height: "400px",
            borderRadius: "200px",
            background: isProfit
              ? "radial-gradient(circle, rgba(34,197,94,0.15) 0%, transparent 70%)"
              : "radial-gradient(circle, rgba(239,68,68,0.15) 0%, transparent 70%)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: "-50px",
            left: "-50px",
            width: "300px",
            height: "300px",
            borderRadius: "150px",
            background:
              "radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 70%)",
            display: "flex",
          }}
        />

        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "32px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{ fontSize: "32px" }}>🏴‍☠️</span>
            <span
              style={{
                fontSize: "28px",
                fontWeight: "bold",
                color: "#a78bfa",
                letterSpacing: "2px",
              }}
            >
              TRENCH CARD
            </span>
          </div>
          <span style={{ fontSize: "18px", color: "#6b7280" }}>
            solpnl.xyz
          </span>
        </div>

        {/* Wallet */}
        <div
          style={{
            fontSize: "20px",
            color: "#9ca3af",
            marginBottom: "8px",
            display: "flex",
          }}
        >
          {shortenAddr(wallet)}
        </div>

        {/* Divider */}
        <div
          style={{
            width: "100%",
            height: "1px",
            background:
              "linear-gradient(90deg, rgba(139,92,246,0.5) 0%, rgba(139,92,246,0.1) 100%)",
            marginBottom: "32px",
            display: "flex",
          }}
        />

        {/* Main P&L */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: "16px",
            marginBottom: "36px",
          }}
        >
          <span style={{ fontSize: "22px", color: "#9ca3af" }}>💰 Total P&L</span>
          <span
            style={{
              fontSize: "56px",
              fontWeight: "bold",
              color: isProfit ? "#22c55e" : "#ef4444",
              letterSpacing: "-1px",
            }}
          >
            {fmtUsd(totalPnl)}
          </span>
        </div>

        {/* Stats grid */}
        <div
          style={{
            display: "flex",
            gap: "40px",
            marginBottom: "32px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "16px", color: "#6b7280" }}>
              🎯 Win Rate
            </span>
            <span
              style={{ fontSize: "32px", fontWeight: "bold", color: "#e5e7eb" }}
            >
              {fmtPct(winRate)} ({wins}/{trades})
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "16px", color: "#6b7280" }}>
              🏆 Best Win
            </span>
            <span
              style={{ fontSize: "32px", fontWeight: "bold", color: "#22c55e" }}
            >
              {bestWin} {bestWinPnl}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "16px", color: "#6b7280" }}>
              💀 Worst Loss
            </span>
            <span
              style={{ fontSize: "32px", fontWeight: "bold", color: "#ef4444" }}
            >
              {worstLoss} {worstLossPnl}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: "auto",
          }}
        >
          <span style={{ fontSize: "16px", color: "#6b7280" }}>
            📅 Last {period}
          </span>
          <span
            style={{
              fontSize: "18px",
              color: "#a78bfa",
              fontWeight: "600",
            }}
          >
            solpnl.xyz — Know Your Trenches
          </span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
