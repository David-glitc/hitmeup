import { eq, desc, sql } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { getStorageLimits } from "@/lib/settings";

export async function getUserDashboardData(userId: string) {
  const db = getDb();
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!user) return null;

  const sites = await db.query.sites.findMany({
    where: eq(schema.sites.ownerUserId, userId),
    orderBy: desc(schema.sites.updatedAt),
  });

  const deployments = await db.query.deployments.findMany({
    orderBy: desc(schema.deployments.deployedAt),
    limit: 10,
  });

  const userSiteIds = new Set(sites.map((s) => s.id));
  const userDeployments = deployments.filter((d) => userSiteIds.has(d.siteId));

  const domains = [];
  for (const site of sites) {
    const siteDomains = await db.query.customDomains.findMany({
      where: eq(schema.customDomains.siteId, site.id),
    });
    domains.push(...siteDomains);
  }

  return {
    user,
    sites,
    deployments: userDeployments,
    domains,
    stats: {
      projects: sites.length,
      domains: domains.length,
      storageUsed: user.storageUsed,
      storageQuota: user.storageQuota,
      deploys: userDeployments.length,
    },
  };
}

export async function getAdminDashboardData() {
  const db = getDb();
  const { globalCap } = await getStorageLimits();

  const [storageUsed] = await db
    .select({ total: sql<number>`coalesce(sum(${schema.sites.storageUsed}), 0)` })
    .from(schema.sites);

  const users = await db.query.users.findMany({ orderBy: desc(schema.users.createdAt) });
  const sites = await db.query.sites.findMany({ orderBy: desc(schema.sites.storageUsed) });
  const pendingPayments = await db.query.paymentIntents.findMany({
    where: sql`${schema.paymentIntents.status} IN ('submitted', 'pending_review')`,
    orderBy: desc(schema.paymentIntents.createdAt),
  });

  return {
    stats: {
      users: users.length,
      sites: sites.length,
      storageUsed: storageUsed.total,
      globalCap,
    },
    users,
    sites,
    pendingPayments,
  };
}
