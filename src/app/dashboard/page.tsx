import Link from "next/link";
import { FolderKanban, Globe, HardDrive, Rocket } from "lucide-react";
import { requireUser } from "@/lib/auth/session";
import { getUserDashboardData } from "@/lib/dashboard-data";
import { formatBytes, timeAgo } from "@/lib/utils";
import { siteUrl as buildSiteUrl } from "@/lib/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

export default async function DashboardOverview() {
  const session = await requireUser();
  const data = await getUserDashboardData(session!.userId!);
  if (!data) return null;

  const { user, sites, deployments, stats } = data;
  const storagePct = (stats.storageUsed / stats.storageQuota) * 100;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-white">
          Welcome back, {user.email.split("@")[0]}!
        </h2>
        <p className="text-sm text-zinc-400">Here&apos;s your hosting overview</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "My Projects", value: `${stats.projects}`, icon: FolderKanban },
          { label: "My Domains", value: `${stats.domains}`, icon: Globe },
          { label: "Storage", value: formatBytes(stats.storageUsed), icon: HardDrive },
          { label: "Deploys", value: `${stats.deploys}`, icon: Rocket },
        ].map((card) => (
          <Card key={card.label} className="bg-zinc-900/50">
            <CardContent className="flex items-center gap-4 pt-6">
              <div className="rounded-lg bg-green-500/10 p-3">
                <card.icon className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-xs text-zinc-500">{card.label}</p>
                <p className="text-xl font-semibold">{card.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">Storage usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between text-sm text-zinc-400 mb-2">
            <span>{formatBytes(stats.storageUsed)} used</span>
            <span>{formatBytes(stats.storageQuota)} total</span>
          </div>
          <Progress value={storagePct} />
        </CardContent>
      </Card>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold text-white">Recently deployed</h3>
          <Link href="/dashboard/deployments" className="text-sm text-green-400 hover:underline">
            See all
          </Link>
        </div>
        {sites.length === 0 ? (
          <Card className="bg-zinc-900/50">
            <CardContent className="py-8 text-center text-zinc-400">
              No projects yet.{" "}
              <Link href="/dashboard/projects" className="text-green-400 hover:underline">
                Create one
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {sites.slice(0, 4).map((site) => (
              <Card key={site.id} className="bg-zinc-900/50">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">{site.name}</p>
                      <a
                        href={buildSiteUrl(site.slug)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-green-400 hover:underline"
                      >
                        {site.slug}.chessonchain.online
                      </a>
                    </div>
                    <Badge variant="secondary">{timeAgo(site.updatedAt)}</Badge>
                  </div>
                  <p className="mt-2 text-xs text-zinc-500">{formatBytes(site.storageUsed)}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
