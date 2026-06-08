import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import fs from "fs";
import path from "path";
import { config } from "@/lib/config";
import * as schema from "./schema";

let dbInstance: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  if (!dbInstance) {
    fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
    const sqlite = new Database(config.databasePath);
    sqlite.pragma("journal_mode = WAL");
    sqlite.pragma("foreign_keys = ON");
    dbInstance = drizzle(sqlite, { schema });
    migrate(sqlite);
    seedDefaults(sqlite);
  }
  return dbInstance;
}

function migrate(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      storage_quota INTEGER NOT NULL DEFAULT 52428800,
      storage_used INTEGER NOT NULL DEFAULT 0,
      paid_at INTEGER,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS guest_sessions (
      id TEXT PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      storage_used INTEGER NOT NULL DEFAULT 0,
      slug TEXT,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sites (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT REFERENCES users(id),
      guest_session_id TEXT REFERENCES guest_sessions(id),
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      storage_used INTEGER NOT NULL DEFAULT 0,
      request_count INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS deployments (
      id TEXT PRIMARY KEY,
      site_id TEXT NOT NULL REFERENCES sites(id),
      size_bytes INTEGER NOT NULL,
      deployed_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS payment_intents (
      id TEXT PRIMARY KEY,
      user_email TEXT,
      user_id TEXT REFERENCES users(id),
      site_id TEXT REFERENCES sites(id),
      type TEXT NOT NULL,
      chain TEXT NOT NULL,
      tx_hash TEXT,
      amount_usdc INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      domain TEXT,
      created_at INTEGER NOT NULL,
      verified_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS custom_domains (
      id TEXT PRIMARY KEY,
      site_id TEXT NOT NULL REFERENCES sites(id),
      domain TEXT NOT NULL UNIQUE,
      verified INTEGER NOT NULL DEFAULT 0,
      paid_at INTEGER,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS storage_ledger (
      id TEXT PRIMARY KEY,
      site_id TEXT REFERENCES sites(id),
      user_id TEXT REFERENCES users(id),
      guest_session_id TEXT REFERENCES guest_sessions(id),
      delta_bytes INTEGER NOT NULL,
      reason TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

function seedDefaults(sqlite: Database.Database) {
  const defaults: Record<string, string> = {
    wallet_solana: config.wallets.solana,
    wallet_base: config.wallets.base,
    wallet_ethereum: config.wallets.ethereum,
    wallet_tron: config.wallets.tron,
    guest_storage_quota: String(config.guestStorageQuota),
    user_storage_quota: String(config.userStorageQuota),
    global_storage_cap: String(config.globalStorageCap),
    guest_ttl_days: String(config.guestTtlDays),
    account_price_usdc: String(config.accountPriceUsdc),
    domain_price_usdc: String(config.domainPriceUsdc),
  };

  const insert = sqlite.prepare(
    "INSERT OR IGNORE INTO app_settings (key, value) VALUES (?, ?)",
  );
  for (const [key, value] of Object.entries(defaults)) {
    if (value) insert.run(key, value);
  }
}

export { schema };
