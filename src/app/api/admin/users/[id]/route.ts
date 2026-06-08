import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";

const updateSchema = z.object({
  storageQuota: z.number().int().positive().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  const updates: Partial<typeof schema.users.$inferInsert> = {};
  if (parsed.data.storageQuota) updates.storageQuota = parsed.data.storageQuota;

  await db.update(schema.users).set(updates).where(eq(schema.users.id, id));
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, id) });
  return NextResponse.json({ user });
}
