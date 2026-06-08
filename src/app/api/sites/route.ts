import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";
import { randomSlug, slugify } from "@/lib/utils";
import { siteUrl } from "@/lib/config";

const createSchema = z.object({
  name: z.string().min(1).max(64),
  slug: z.string().optional(),
});

export async function GET() {
  const session = await getSession();
  const db = getDb();

  if (session.userId) {
    const sites = await db.query.sites.findMany({
      where: eq(schema.sites.ownerUserId, session.userId),
    });
    return NextResponse.json({ sites });
  }

  if (session.guestId) {
    const sites = await db.query.sites.findMany({
      where: eq(schema.sites.guestSessionId, session.guestId),
    });
    return NextResponse.json({ sites });
  }

  return NextResponse.json({ sites: [] });
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session.userId && !session.guestId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  let slug = parsed.data.slug ? slugify(parsed.data.slug) : randomSlug();
  if (!slug) slug = randomSlug();

  const existing = await db.query.sites.findFirst({ where: eq(schema.sites.slug, slug) });
  if (existing) slug = `${slug}-${randomSlug(4)}`;

  const id = nanoid();
  const now = new Date();

  await db.insert(schema.sites).values({
    id,
    ownerUserId: session.userId ?? null,
    guestSessionId: session.guestId ?? null,
    slug,
    name: parsed.data.name,
    storageUsed: 0,
    requestCount: 0,
    createdAt: now,
    updatedAt: now,
  });

  if (session.guestId) {
    await db
      .update(schema.guestSessions)
      .set({ slug })
      .where(eq(schema.guestSessions.id, session.guestId));
  }

  const site = await db.query.sites.findFirst({ where: eq(schema.sites.id, id) });
  return NextResponse.json({ site, url: siteUrl(slug) });
}
