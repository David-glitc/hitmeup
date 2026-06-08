import { eq } from "drizzle-orm";
import { config } from "@/lib/config";
import { getDb, schema } from "@/lib/db";

export async function getSetting(key: string, fallback = ""): Promise<string> {
  const db = getDb();
  const row = await db.query.appSettings.findFirst({
    where: eq(schema.appSettings.key, key),
  });
  return row?.value ?? fallback;
}

export async function setSetting(key: string, value: string) {
  const db = getDb();
  await db
    .insert(schema.appSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: schema.appSettings.key, set: { value } });
}

export async function getWalletAddresses() {
  return {
    solana: (await getSetting("wallet_solana")) || config.wallets.solana,
    base: (await getSetting("wallet_base")) || config.wallets.base,
    ethereum: (await getSetting("wallet_ethereum")) || config.wallets.ethereum,
    tron: (await getSetting("wallet_tron")) || config.wallets.tron,
  };
}

export async function getStorageLimits() {
  const globalCap = Number(
    (await getSetting("global_storage_cap")) || config.globalStorageCap,
  );
  const guestQuota = Number(
    (await getSetting("guest_storage_quota")) || config.guestStorageQuota,
  );
  const userQuota = Number(
    (await getSetting("user_storage_quota")) || config.userStorageQuota,
  );
  return { globalCap, guestQuota, userQuota };
}
