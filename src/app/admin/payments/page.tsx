import { getAdminDashboardData } from "@/lib/dashboard-data";
import { formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PaymentActions } from "@/components/admin/payment-actions";

export default async function AdminPaymentsPage() {
  const data = await getAdminDashboardData();

  const allPayments = [...data.pendingPayments];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Payments</h2>
        <p className="text-sm text-zinc-400">Review and approve USDC payments</p>
      </div>

      <div className="space-y-3">
        {allPayments.map((p) => (
          <Card key={p.id} className="bg-zinc-900/50">
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="font-medium">
                  {p.type} — ${p.amountUsdc} USDC on {p.chain}
                </p>
                <p className="text-sm text-zinc-400">
                  {p.userEmail ?? "No email"} · {formatDate(p.createdAt)}
                </p>
                {p.txHash && (
                  <p className="text-xs text-zinc-500 mt-1 truncate max-w-md">
                    Tx: {p.txHash}
                  </p>
                )}
                {p.domain && <p className="text-xs text-green-400">Domain: {p.domain}</p>}
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={p.status === "pending_review" ? "warning" : "secondary"}>
                  {p.status}
                </Badge>
                {(p.status === "submitted" || p.status === "pending_review") && (
                  <PaymentActions paymentId={p.id} />
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {allPayments.length === 0 && (
          <p className="text-center text-zinc-500 py-8">No pending payments.</p>
        )}
      </div>
    </div>
  );
}
