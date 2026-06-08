import { nanoid } from "nanoid";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { config } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { getWalletAddresses } from "@/lib/settings";

const intentSchema = z.object({
  type: z.enum(["account", "domain"]),
  chain: z.enum(["solana", "base", "ethereum", "tron"]),
  domain: z.string().optional(),
  siteId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = intentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { type, chain, domain, siteId } = parsed.data;
  const amountUsdc = type === "account" ? config.accountPriceUsdc : config.domainPriceUsdc;
  const wallets = await getWalletAddresses();
  const wallet = wallets[chain];

  if (!wallet) {
    return NextResponse.json({ error: "Wallet not configured for this chain" }, { status: 400 });
  }

  const session = await getSession();
  const db = getDb();
  const id = nanoid();

  await db.insert(schema.paymentIntents).values({
    id,
    userEmail: session.email ?? null,
    userId: session.userId ?? null,
    siteId: siteId ?? null,
    type,
    chain,
    amountUsdc,
    status: "pending",
    domain: domain ?? null,
    createdAt: new Date(),
  });

  return NextResponse.json({
    intent: { id, type, chain, amountUsdc, wallet },
  });
}
