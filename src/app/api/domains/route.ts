import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";

const domainSchema = z.object({
  siteId: z.string(),
  domain: z.string().min(3),
});

export async function GET() {
  const session = await requireUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = getDb();
  const sites = await db.query.sites.findMany({
    where: eq(schema.sites.ownerUserId, session.userId!),
  });

  const siteIds = sites.map((s) => s.id);
  const domains = [];
  for (const siteId of siteIds) {
    const siteDomains = await db.query.customDomains.findMany({
      where: eq(schema.customDomains.siteId, siteId),
    });
    domains.push(...siteDomains);
  }

  return NextResponse.json({ domains });
}

export async function POST(request: NextRequest) {
  const session = await requireUser();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const parsed = domainSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { siteId, domain } = parsed.data;
  const db = getDb();

  const site = await db.query.sites.findFirst({
    where: eq(schema.sites.id, siteId),
  });

  if (!site || site.ownerUserId !== session.userId) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  const cleanDomain = domain.toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const existing = await db.query.customDomains.findFirst({
    where: eq(schema.customDomains.domain, cleanDomain),
  });

  if (existing) {
    return NextResponse.json({ error: "Domain already taken" }, { status: 409 });
  }

  return NextResponse.json({
    message: "Complete $10 USDC payment to activate domain",
    siteId,
    domain: cleanDomain,
    dnsInstructions: {
      type: "CNAME",
      name: cleanDomain.startsWith("www.") ? "www" : "@",
      value: "hitmeup.chessonchain.online",
    },
  });
}
