import { getAdminDashboardData } from "@/lib/dashboard-data";
import { formatBytes } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default async function AdminStoragePage() {
  const data = await getAdminDashboardData();
  const storagePct = (data.stats.storageUsed / data.stats.globalCap) * 100;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Storage Management</h2>
        <p className="text-sm text-zinc-400">10GB VPS allocation across all sites</p>
      </div>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">Global usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between text-sm text-zinc-400 mb-2">
            <span>{formatBytes(data.stats.storageUsed)}</span>
            <span>{formatBytes(data.stats.globalCap)}</span>
          </div>
          <Progress value={storagePct} />
          <p className="mt-2 text-xs text-zinc-500">
            {((storagePct)).toFixed(1)}% of VPS storage allocated to hitmeup
          </p>
        </CardContent>
      </Card>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">Storage by site</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.sites.map((site) => (
            <div key={site.id}>
              <div className="flex justify-between text-sm mb-1">
                <span>{site.slug}</span>
                <span className="text-zinc-400">{formatBytes(site.storageUsed)}</span>
              </div>
              <Progress value={(site.storageUsed / data.stats.globalCap) * 100} />
            </div>
          ))}
          {data.sites.length === 0 && (
            <p className="text-zinc-500 text-sm">No sites deployed yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
