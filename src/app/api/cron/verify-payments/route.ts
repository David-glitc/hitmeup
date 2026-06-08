import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { processPendingPayments } from "@/lib/payments/verify";

export async function GET(request: NextRequest) {
  const secret = request.headers.get("x-cron-secret");
  if (secret !== config.cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = await processPendingPayments();
  return NextResponse.json({ processed: results.length, results });
}
