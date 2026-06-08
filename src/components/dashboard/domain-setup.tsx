"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PaymentFlow } from "@/components/payments/payment-flow";

interface Site {
  id: string;
  name: string;
  slug: string;
}

export function DomainSetup({ sites }: { sites: Site[] }) {
  const router = useRouter();
  const [siteId, setSiteId] = useState(sites[0]?.id ?? "");
  const [domain, setDomain] = useState("");
  const [step, setStep] = useState<"form" | "payment" | "done">("form");

  if (sites.length === 0) {
    return <p className="text-sm text-zinc-500">Create a project first.</p>;
  }

  return (
    <div className="space-y-4">
      {step === "form" && (
        <>
          <div className="space-y-2">
            <Label>Project</Label>
            <select
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 text-sm text-zinc-100"
            >
              {sites.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Custom domain</Label>
            <Input
              placeholder="example.com"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
            />
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 text-sm text-zinc-400">
            <p className="font-medium text-zinc-300 mb-2">DNS setup (after payment)</p>
            <p>Add a CNAME record pointing to <code className="text-green-400">hitmeup.chessonchain.online</code></p>
          </div>
          <Button onClick={() => setStep("payment")} disabled={!domain.trim()}>
            Continue to payment
          </Button>
        </>
      )}

      {step === "payment" && (
        <>
          <PaymentFlow
            type="domain"
            amount={10}
            domain={domain}
            siteId={siteId}
            onVerified={() => {
              setStep("done");
              router.refresh();
            }}
          />
          <Button variant="ghost" onClick={() => setStep("form")}>Back</Button>
        </>
      )}

      {step === "done" && (
        <div className="text-green-400 text-sm">
          Domain {domain} activated! Point your DNS CNAME to hitmeup.chessonchain.online
        </div>
      )}
    </div>
  );
}
