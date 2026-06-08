import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getWalletAddresses, setSetting, getStorageLimits } from "@/lib/settings";

const settingsSchema = z.object({
  wallet_solana: z.string().optional(),
  wallet_base: z.string().optional(),
  wallet_ethereum: z.string().optional(),
  wallet_tron: z.string().optional(),
  guest_storage_quota: z.string().optional(),
  user_storage_quota: z.string().optional(),
  global_storage_cap: z.string().optional(),
});

export async function GET() {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const wallets = await getWalletAddresses();
  const limits = await getStorageLimits();

  return NextResponse.json({ wallets, limits });
}

export async function PUT(request: NextRequest) {
  const session = await requireAdmin();
  if (!session) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  for (const [key, value] of Object.entries(parsed.data)) {
    if (value !== undefined) {
      await setSetting(key, value);
    }
  }

  return NextResponse.json({ ok: true });
}
