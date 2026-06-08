"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function PaymentActions({ paymentId }: { paymentId: string }) {
  const router = useRouter();

  async function handleAction(action: "approve" | "reject") {
    await fetch(`/api/admin/payments/${paymentId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" onClick={() => handleAction("approve")}>Approve</Button>
      <Button size="sm" variant="destructive" onClick={() => handleAction("reject")}>Reject</Button>
    </div>
  );
}
