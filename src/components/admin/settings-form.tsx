"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SettingsFormProps {
  wallets: { solana: string; base: string; ethereum: string; tron: string };
  limits: { globalCap: number; guestQuota: number; userQuota: number };
}

export function AdminSettingsForm({ wallets, limits }: SettingsFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    wallet_solana: wallets.solana,
    wallet_base: wallets.base,
    wallet_ethereum: wallets.ethereum,
    wallet_tron: wallets.tron,
    global_storage_cap: String(limits.globalCap),
    guest_storage_quota: String(limits.guestQuota),
    user_storage_quota: String(limits.userQuota),
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    setSaved(true);
    router.refresh();
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-xl">
      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">USDC Wallet Addresses</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {(["solana", "base", "ethereum", "tron"] as const).map((chain) => (
            <div key={chain} className="space-y-2">
              <Label className="capitalize">{chain}</Label>
              <Input
                value={form[`wallet_${chain}` as keyof typeof form]}
                onChange={(e) => setForm({ ...form, [`wallet_${chain}`]: e.target.value })}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">Storage Quotas (bytes)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Global cap (10GB = 10737418240)</Label>
            <Input
              value={form.global_storage_cap}
              onChange={(e) => setForm({ ...form, global_storage_cap: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Guest quota (2MB = 2097152)</Label>
            <Input
              value={form.guest_storage_quota}
              onChange={(e) => setForm({ ...form, guest_storage_quota: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>User quota (50MB = 52428800)</Label>
            <Input
              value={form.user_storage_quota}
              onChange={(e) => setForm({ ...form, user_storage_quota: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" disabled={loading}>
        {loading ? "Saving..." : saved ? "Saved!" : "Save settings"}
      </Button>
    </form>
  );
}
