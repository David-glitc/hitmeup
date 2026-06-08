import { getAdminDashboardData } from "@/lib/dashboard-data";
import { formatBytes } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

export default async function AdminOverview() {
  const data = await getAdminDashboardData();
  const storagePct = (data.stats.storageUsed / data.stats.globalCap) * 100;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-white">Master Admin</h2>
        <p className="text-sm text-zinc-400">Platform overview and storage management</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Users", value: data.stats.users },
          { label: "Sites", value: data.stats.sites },
          { label: "Storage Used", value: formatBytes(data.stats.storageUsed) },
          { label: "Pending Payments", value: data.pendingPayments.length },
        ].map((card) => (
          <Card key={card.label} className="bg-zinc-900/50">
            <CardContent className="pt-6">
              <p className="text-xs text-zinc-500">{card.label}</p>
              <p className="text-2xl font-semibold">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">VPS Storage — 10GB allocation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between text-sm text-zinc-400 mb-2">
            <span>{formatBytes(data.stats.storageUsed)} used</span>
            <span>{formatBytes(data.stats.globalCap)} cap</span>
          </div>
          <Progress value={storagePct} />
        </CardContent>
      </Card>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">Top sites by storage</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.sites.slice(0, 10).map((site) => (
            <div key={site.id} className="flex items-center justify-between text-sm">
              <span>{site.slug}.chessonchain.online</span>
              <span className="text-zinc-400">{formatBytes(site.storageUsed)}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {data.pendingPayments.length > 0 && (
        <Card className="bg-zinc-900/50">
          <CardHeader>
            <CardTitle className="text-base">Pending payments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.pendingPayments.slice(0, 5).map((p) => (
              <div key={p.id} className="flex items-center justify-between text-sm">
                <span>{p.type} — {p.chain} — ${p.amountUsdc}</span>
                <Badge variant="warning">{p.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
