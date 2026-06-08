import { nanoid } from "nanoid";
import { NextResponse } from "next/server";
import { hashToken } from "@/lib/crypto";
import { config } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { randomSlug } from "@/lib/utils";

export async function POST() {
  const session = await getSession();
  if (session.guestId) {
    return NextResponse.json({ guestId: session.guestId, existing: true });
  }

  const db = getDb();
  const token = nanoid(32);
  const id = nanoid();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + config.guestTtlDays);

  await db.insert(schema.guestSessions).values({
    id,
    token: hashToken(token),
    storageUsed: 0,
    expiresAt,
    createdAt: new Date(),
  });

  session.guestId = id;
  session.guestToken = token;
  session.isLoggedIn = false;
  await session.save();

  return NextResponse.json({ guestId: id, slug: randomSlug() });
}
