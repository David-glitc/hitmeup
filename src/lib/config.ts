import path from "path";

function env(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (!value) throw new Error(`Missing env: ${key}`);
  return value;
}

function envInt(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const dataDir = process.env.DATA_DIR ?? path.join(process.cwd(), "data");

export const config = {
  appUrl: process.env.APP_URL ?? "http://localhost:3000",
  platformHost: process.env.PLATFORM_HOST ?? "hitmeup.chessonchain.online",
  siteDomain: process.env.SITE_DOMAIN ?? "chessonchain.online",
  sessionSecret: process.env.SESSION_SECRET ?? "dev-secret-change-in-production-32chars",
  encryptionKey: process.env.ENCRYPTION_KEY ?? "dev-encryption-key-change-in-production-64hexchars000000",
  cronSecret: process.env.CRON_SECRET ?? "dev-cron-secret",
  masterAdminEmail: process.env.MASTER_ADMIN_EMAIL ?? "admin@example.com",
  dataDir,
  sitesDir: path.join(dataDir, "sites"),
  databasePath: process.env.DATABASE_PATH ?? path.join(dataDir, "hitmeup.db"),
  globalStorageCap: envInt("GLOBAL_STORAGE_CAP_BYTES", 10 * 1024 * 1024 * 1024),
  guestStorageQuota: envInt("GUEST_STORAGE_QUOTA_BYTES", 2 * 1024 * 1024),
  userStorageQuota: envInt("USER_STORAGE_QUOTA_BYTES", 50 * 1024 * 1024),
  guestTtlDays: envInt("GUEST_TTL_DAYS", 7),
  accountPriceUsdc: envInt("ACCOUNT_PRICE_USDC", 5),
  domainPriceUsdc: envInt("DOMAIN_PRICE_USDC", 10),
  wallets: {
    solana: process.env.WALLET_SOLANA ?? "",
    base: process.env.WALLET_BASE ?? "",
    ethereum: process.env.WALLET_ETHEREUM ?? "",
    tron: process.env.WALLET_TRON ?? "",
  },
  rpc: {
    solana: process.env.SOLANA_RPC_URL ?? "",
    base: process.env.BASE_RPC_URL ?? "",
    ethereum: process.env.ETH_RPC_URL ?? "",
    tronApiKey: process.env.TRON_API_KEY ?? "",
  },
} as const;

export function siteUrl(slug: string): string {
  if (config.platformHost.includes("localhost")) {
    return `http://${slug}.localhost:3000`;
  }
  return `https://${slug}.${config.siteDomain}`;
}

export function platformUrl(path = ""): string {
  const base = config.appUrl.replace(/\/$/, "");
  return `${base}${path}`;
}
