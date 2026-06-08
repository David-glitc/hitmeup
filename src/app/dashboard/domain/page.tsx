import { requireUser } from "@/lib/auth/session";
import { getUserDashboardData } from "@/lib/dashboard-data";
import { siteUrl } from "@/lib/config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DomainSetup } from "@/components/dashboard/domain-setup";

export default async function DomainPage() {
  const session = await requireUser();
  const data = await getUserDashboardData(session!.userId!);
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Domains</h2>
        <p className="text-sm text-zinc-400">Manage subdomains and custom domains</p>
      </div>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">Default subdomains</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.sites.map((site) => (
            <div key={site.id} className="flex items-center justify-between rounded-lg border border-zinc-800 px-4 py-3">
              <div>
                <p className="font-medium">{site.name}</p>
                <a href={siteUrl(site.slug)} className="text-sm text-green-400 hover:underline">
                  {site.slug}.chessonchain.online
                </a>
              </div>
              <Badge>Free</Badge>
            </div>
          ))}
          {data.sites.length === 0 && (
            <p className="text-zinc-500 text-sm">Create a project first to get a subdomain.</p>
          )}
        </CardContent>
      </Card>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">Custom domains — $10 USDC lifetime</CardTitle>
        </CardHeader>
        <CardContent>
          <DomainSetup sites={data.sites.map((s) => ({ id: s.id, name: s.name, slug: s.slug }))} />
          {data.domains.length > 0 && (
            <div className="mt-6 space-y-2">
              <p className="text-sm font-medium text-zinc-300">Active custom domains</p>
              {data.domains.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-lg border border-zinc-800 px-4 py-3">
                  <span className="text-green-400">{d.domain}</span>
                  <Badge variant={d.verified ? "default" : "warning"}>
                    {d.verified ? "Active" : "Pending"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
