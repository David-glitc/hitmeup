import { requireUser } from "@/lib/auth/session";
import { getUserDashboardData } from "@/lib/dashboard-data";
import { formatBytes } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default async function UsagePage() {
  const session = await requireUser();
  const data = await getUserDashboardData(session!.userId!);
  if (!data) return null;

  const { user, sites, stats } = data;
  const storagePct = (stats.storageUsed / stats.storageQuota) * 100;
  const totalRequests = sites.reduce((sum, s) => sum + s.requestCount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Usage</h2>
        <p className="text-sm text-zinc-400">Storage and request metrics</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-zinc-900/50">
          <CardHeader>
            <CardTitle className="text-base">Storage</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between text-sm text-zinc-400 mb-2">
              <span>{formatBytes(stats.storageUsed)}</span>
              <span>{formatBytes(stats.storageQuota)}</span>
            </div>
            <Progress value={storagePct} />
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/50">
          <CardHeader>
            <CardTitle className="text-base">Requests</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{totalRequests}</p>
            <p className="text-sm text-zinc-400">Total page views across all sites</p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">Storage by project</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {sites.map((site) => (
            <div key={site.id}>
              <div className="flex justify-between text-sm mb-1">
                <span>{site.name}</span>
                <span className="text-zinc-400">{formatBytes(site.storageUsed)}</span>
              </div>
              <Progress value={(site.storageUsed / stats.storageQuota) * 100} />
            </div>
          ))}
          {sites.length === 0 && (
            <p className="text-zinc-500 text-sm">No projects yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
