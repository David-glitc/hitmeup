import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";

const actionSchema = z.object({
  action: z.enum(["approve", "reject"]),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  const intent = await db.query.paymentIntents.findFirst({
    where: eq(schema.paymentIntents.id, id),
  });

  if (!intent) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (parsed.data.action === "reject") {
    await db
      .update(schema.paymentIntents)
      .set({ status: "rejected" })
      .where(eq(schema.paymentIntents.id, id));
    return NextResponse.json({ status: "rejected" });
  }

  await db
    .update(schema.paymentIntents)
    .set({ status: "verified", verifiedAt: new Date() })
    .where(eq(schema.paymentIntents.id, id));

  if (intent.type === "domain" && intent.domain && intent.siteId) {
    const existing = await db.query.customDomains.findFirst({
      where: eq(schema.customDomains.domain, intent.domain),
    });
    if (!existing) {
      await db.insert(schema.customDomains).values({
        id: nanoid(),
        siteId: intent.siteId,
        domain: intent.domain.toLowerCase(),
        verified: true,
        paidAt: new Date(),
        createdAt: new Date(),
      });
    }
  }

  return NextResponse.json({ status: "verified" });
}
