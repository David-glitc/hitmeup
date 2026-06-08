import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/password";
import { getSession } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { getStorageLimits } from "@/lib/settings";

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  paymentIntentId: z.string(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { email, password, paymentIntentId } = parsed.data;
  const db = getDb();

  const existing = await db.query.users.findFirst({
    where: eq(schema.users.email, email.toLowerCase()),
  });
  if (existing) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  const intent = await db.query.paymentIntents.findFirst({
    where: eq(schema.paymentIntents.id, paymentIntentId),
  });

  if (!intent || intent.type !== "account" || intent.status !== "verified") {
    return NextResponse.json({ error: "Payment not verified" }, { status: 402 });
  }

  const { userQuota } = await getStorageLimits();
  const passwordHash = await hashPassword(password);
  const id = nanoid();
  const isMasterAdmin = email.toLowerCase() === config.masterAdminEmail.toLowerCase();

  await db.insert(schema.users).values({
    id,
    email: email.toLowerCase(),
    passwordHash,
    role: isMasterAdmin ? "master_admin" : "user",
    storageQuota: userQuota,
    storageUsed: 0,
    paidAt: new Date(),
    createdAt: new Date(),
  });

  await db
    .update(schema.paymentIntents)
    .set({ userId: id, userEmail: email.toLowerCase() })
    .where(eq(schema.paymentIntents.id, paymentIntentId));

  const session = await getSession();
  session.userId = id;
  session.email = email.toLowerCase();
  session.role = isMasterAdmin ? "master_admin" : "user";
  session.isLoggedIn = true;
  await session.save();

  return NextResponse.json({ user: { id, email, role: session.role } });
}
