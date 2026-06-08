import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/lib/db";
import { verifyPaymentOnChain } from "@/lib/payments/verify";

const verifySchema = z.object({
  intentId: z.string(),
  txHash: z.string().min(10),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { intentId, txHash } = parsed.data;
  const db = getDb();
  const intent = await db.query.paymentIntents.findFirst({
    where: eq(schema.paymentIntents.id, intentId),
  });

  if (!intent) {
    return NextResponse.json({ error: "Payment intent not found" }, { status: 404 });
  }

  await db
    .update(schema.paymentIntents)
    .set({ txHash, status: "submitted" })
    .where(eq(schema.paymentIntents.id, intentId));

  const result = await verifyPaymentOnChain(intent.chain, txHash, intent.amountUsdc);

  if (result.verified) {
    await db
      .update(schema.paymentIntents)
      .set({ status: "verified", verifiedAt: new Date() })
      .where(eq(schema.paymentIntents.id, intentId));

    if (intent.type === "domain" && intent.domain && intent.siteId) {
      await db.insert(schema.customDomains).values({
        id: nanoid(),
        siteId: intent.siteId,
        domain: intent.domain.toLowerCase(),
        verified: true,
        paidAt: new Date(),
        createdAt: new Date(),
      });
    }

    return NextResponse.json({ status: "verified" });
  }

  await db
    .update(schema.paymentIntents)
    .set({ status: "pending_review" })
    .where(eq(schema.paymentIntents.id, intentId));

  return NextResponse.json({
    status: "pending_review",
    reason: result.reason ?? "Auto-verification failed. Admin will review shortly.",
  });
}
