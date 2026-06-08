"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function UserQuotaForm({ userId, currentQuota }: { userId: string; currentQuota: number }) {
  const router = useRouter();
  const [quotaMb, setQuotaMb] = useState(Math.round(currentQuota / 1024 / 1024));
  const [loading, setLoading] = useState(false);

  async function handleSave() {
    setLoading(true);
    await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storageQuota: quotaMb * 1024 * 1024 }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        value={quotaMb}
        onChange={(e) => setQuotaMb(Number(e.target.value))}
        className="w-20"
        min={1}
      />
      <span className="text-xs text-zinc-500">MB</span>
      <Button size="sm" variant="secondary" onClick={handleSave} disabled={loading}>
        Save
      </Button>
    </div>
  );
}
