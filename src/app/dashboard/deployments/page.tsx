import { requireUser } from "@/lib/auth/session";
import { getUserDashboardData } from "@/lib/dashboard-data";
import { formatBytes, formatDate } from "@/lib/utils";
import { siteUrl } from "@/lib/config";
import { Card, CardContent } from "@/components/ui/card";

export default async function DeploymentsPage() {
  const session = await requireUser();
  const data = await getUserDashboardData(session!.userId!);
  if (!data) return null;

  const siteMap = new Map(data.sites.map((s) => [s.id, s]));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Deployments</h2>
        <p className="text-sm text-zinc-400">Recent deploy history</p>
      </div>

      <div className="space-y-3">
        {data.deployments.map((dep) => {
          const site = siteMap.get(dep.siteId);
          return (
            <Card key={dep.id} className="bg-zinc-900/50">
              <CardContent className="flex items-center justify-between pt-6">
                <div>
                  <p className="font-medium">{site?.name ?? "Unknown"}</p>
                  <p className="text-sm text-zinc-400">{formatDate(dep.deployedAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-green-400">
                    {site ? `${site.slug}.chessonchain.online` : ""}
                  </p>
                  <p className="text-xs text-zinc-500">{formatBytes(dep.sizeBytes)}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {data.deployments.length === 0 && (
          <p className="text-center text-zinc-500 py-8">No deployments yet.</p>
        )}
      </div>
    </div>
  );
}
