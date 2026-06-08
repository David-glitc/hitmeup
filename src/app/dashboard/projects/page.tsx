import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import { getUserDashboardData } from "@/lib/dashboard-data";
import { formatBytes, timeAgo } from "@/lib/utils";
import { siteUrl } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CreateProjectForm } from "@/components/dashboard/create-project-form";

export default async function ProjectsPage() {
  const session = await requireUser();
  const data = await getUserDashboardData(session!.userId!);
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Projects</h2>
          <p className="text-sm text-zinc-400">Manage your static sites</p>
        </div>
      </div>

      <CreateProjectForm />

      <div className="grid gap-4">
        {data.sites.map((site) => (
          <Card key={site.id} className="bg-zinc-900/50">
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="font-medium">{site.name}</p>
                <a
                  href={siteUrl(site.slug)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-green-400 hover:underline"
                >
                  {site.slug}.chessonchain.online
                </a>
                <p className="mt-1 text-xs text-zinc-500">
                  {formatBytes(site.storageUsed)} · Updated {timeAgo(site.updatedAt)}
                </p>
              </div>
              <Button asChild variant="secondary" size="sm">
                <Link href={`/dashboard/projects/${site.id}`}>Edit</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
        {data.sites.length === 0 && (
          <p className="text-center text-zinc-500 py-8">No projects yet. Create one above.</p>
        )}
      </div>
    </div>
  );
}
