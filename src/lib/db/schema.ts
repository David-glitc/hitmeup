import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["user", "master_admin"] }).notNull().default("user"),
  storageQuota: integer("storage_quota").notNull().default(52428800),
  storageUsed: integer("storage_used").notNull().default(0),
  paidAt: integer("paid_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const guestSessions = sqliteTable("guest_sessions", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  storageUsed: integer("storage_used").notNull().default(0),
  slug: text("slug"),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const sites = sqliteTable("sites", {
  id: text("id").primaryKey(),
  ownerUserId: text("owner_user_id").references(() => users.id),
  guestSessionId: text("guest_session_id").references(() => guestSessions.id),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  storageUsed: integer("storage_used").notNull().default(0),
  requestCount: integer("request_count").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const deployments = sqliteTable("deployments", {
  id: text("id").primaryKey(),
  siteId: text("site_id").notNull().references(() => sites.id),
  sizeBytes: integer("size_bytes").notNull(),
  deployedAt: integer("deployed_at", { mode: "timestamp" }).notNull(),
});

export const paymentIntents = sqliteTable("payment_intents", {
  id: text("id").primaryKey(),
  userEmail: text("user_email"),
  userId: text("user_id").references(() => users.id),
  siteId: text("site_id").references(() => sites.id),
  type: text("type", { enum: ["account", "domain"] }).notNull(),
  chain: text("chain", { enum: ["solana", "base", "ethereum", "tron"] }).notNull(),
  txHash: text("tx_hash"),
  amountUsdc: integer("amount_usdc").notNull(),
  status: text("status", {
    enum: ["pending", "submitted", "verified", "pending_review", "rejected"],
  }).notNull().default("pending"),
  domain: text("domain"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  verifiedAt: integer("verified_at", { mode: "timestamp" }),
});

export const customDomains = sqliteTable("custom_domains", {
  id: text("id").primaryKey(),
  siteId: text("site_id").notNull().references(() => sites.id),
  domain: text("domain").notNull().unique(),
  verified: integer("verified", { mode: "boolean" }).notNull().default(false),
  paidAt: integer("paid_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const storageLedger = sqliteTable("storage_ledger", {
  id: text("id").primaryKey(),
  siteId: text("site_id").references(() => sites.id),
  userId: text("user_id").references(() => users.id),
  guestSessionId: text("guest_session_id").references(() => guestSessions.id),
  deltaBytes: integer("delta_bytes").notNull(),
  reason: text("reason").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export type User = typeof users.$inferSelect;
export type Site = typeof sites.$inferSelect;
export type GuestSession = typeof guestSessions.$inferSelect;
export type PaymentIntent = typeof paymentIntents.$inferSelect;
export type CustomDomain = typeof customDomains.$inferSelect;
