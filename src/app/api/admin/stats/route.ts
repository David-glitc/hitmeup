import { sql, desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";
import { getStorageLimits } from "@/lib/settings";

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = getDb();
  const { globalCap } = await getStorageLimits();

  const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.users);
  const [siteCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.sites);
  const [guestCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.guestSessions);
  const [storageUsed] = await db
    .select({ total: sql<number>`coalesce(sum(${schema.sites.storageUsed}), 0)` })
    .from(schema.sites);

  const pendingPayments = await db.query.paymentIntents.findMany({
    where: sql`${schema.paymentIntents.status} IN ('submitted', 'pending_review')`,
    orderBy: desc(schema.paymentIntents.createdAt),
    limit: 50,
  });

  const topSites = await db.query.sites.findMany({
    orderBy: desc(schema.sites.storageUsed),
    limit: 20,
  });

  const users = await db.query.users.findMany({
    orderBy: desc(schema.users.createdAt),
    limit: 100,
  });

  return NextResponse.json({
    stats: {
      users: userCount.count,
      sites: siteCount.count,
      guests: guestCount.count,
      storageUsed: storageUsed.total,
      globalCap,
    },
    pendingPayments,
    topSites,
    users,
  });
}
