"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Copy, CheckCircle2 } from "lucide-react";

type Chain = "solana" | "base" | "ethereum" | "tron";
type PaymentType = "account" | "domain";

interface PaymentFlowProps {
  type: PaymentType;
  amount: number;
  domain?: string;
  siteId?: string;
  onVerified?: (intentId: string) => void;
}

const CHAINS: { id: Chain; label: string }[] = [
  { id: "solana", label: "Solana" },
  { id: "base", label: "Base" },
  { id: "ethereum", label: "Ethereum" },
  { id: "tron", label: "Tron" },
];

export function PaymentFlow({ type, amount, domain, siteId, onVerified }: PaymentFlowProps) {
  const [chain, setChain] = useState<Chain>("solana");
  const [intentId, setIntentId] = useState("");
  const [wallet, setWallet] = useState("");
  const [txHash, setTxHash] = useState("");
  const [status, setStatus] = useState<"idle" | "pending" | "verified" | "review">("idle");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function createIntent() {
    setLoading(true);
    const res = await fetch("/api/payments/intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, chain, domain, siteId }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setReason(data.error ?? "Failed to create payment");
      return;
    }
    setIntentId(data.intent.id);
    setWallet(data.intent.wallet);
    setStatus("pending");
  }

  async function submitTx() {
    setLoading(true);
    const res = await fetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intentId, txHash }),
    });
    const data = await res.json();
    setLoading(false);

    if (data.status === "verified") {
      setStatus("verified");
      onVerified?.(intentId);
    } else {
      setStatus("review");
      setReason(data.reason ?? "Pending admin review");
    }
  }

  function copyWallet() {
    navigator.clipboard.writeText(wallet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {CHAINS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setChain(c.id)}
            className={`rounded-lg border px-4 py-2 text-sm transition-colors ${
              chain === c.id
                ? "border-green-500 bg-green-500/10 text-green-400"
                : "border-zinc-700 text-zinc-400 hover:border-zinc-600"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {!intentId && (
        <Button onClick={createIntent} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Pay ${amount} USDC on {chain}
        </Button>
      )}

      {status === "pending" && wallet && (
        <Card className="bg-zinc-900/50">
          <CardContent className="pt-6 space-y-4">
            <div>
              <p className="text-sm text-zinc-400">Send exactly <Badge>${amount} USDC</Badge> to:</p>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 break-all rounded bg-zinc-800 px-3 py-2 text-xs text-green-400">
                  {wallet}
                </code>
                <Button variant="secondary" size="icon" onClick={copyWallet}>
                  {copied ? <CheckCircle2 className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="txHash">Transaction hash</Label>
              <Input
                id="txHash"
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                placeholder="Paste your tx hash after payment"
              />
            </div>
            <Button onClick={submitTx} disabled={loading || !txHash}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Verify payment
            </Button>
          </CardContent>
        </Card>
      )}

      {status === "verified" && (
        <div className="flex items-center gap-2 text-green-400 text-sm">
          <CheckCircle2 className="h-4 w-4" />
          Payment verified!
        </div>
      )}

      {status === "review" && (
        <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-400">
          {reason}
        </div>
      )}
    </div>
  );
}
