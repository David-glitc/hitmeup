import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";
import { HtmlEditor } from "@/components/editor/html-editor";

export default async function ProjectEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireUser();
  const { id } = await params;
  const db = getDb();

  const site = await db.query.sites.findFirst({ where: eq(schema.sites.id, id) });
  if (!site || site.ownerUserId !== session!.userId) notFound();

  const user = await db.query.users.findFirst({
    where: eq(schema.users.id, session!.userId!),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">{site.name}</h2>
        <p className="text-sm text-zinc-400">{site.slug}.chessonchain.online</p>
      </div>
      <HtmlEditor
        siteId={site.id}
        quotaBytes={user?.storageQuota ?? 52428800}
        usedBytes={site.storageUsed}
      />
    </div>
  );
}
