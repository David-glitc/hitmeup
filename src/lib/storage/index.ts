import AdmZip from "adm-zip";
import fs from "fs";
import path from "path";
import { eq, sql } from "drizzle-orm";
import { nanoid } from "nanoid";
import { config } from "@/lib/config";
import { decryptBuffer, encryptBuffer } from "@/lib/crypto";
import { getDb, schema } from "@/lib/db";
import { getStorageLimits } from "@/lib/settings";

const ALLOWED_EXTENSIONS = new Set([
  ".html", ".htm", ".css", ".js", ".mjs", ".json",
  ".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp", ".ico",
  ".woff", ".woff2", ".ttf", ".eot", ".txt", ".xml", ".webmanifest",
]);

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html",
  ".htm": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain",
  ".xml": "application/xml",
  ".webmanifest": "application/manifest+json",
};

export class StorageError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = "StorageError";
  }
}

function siteDir(siteId: string): string {
  return path.join(config.sitesDir, siteId);
}

function metaPath(siteId: string): string {
  return path.join(siteDir(siteId), ".meta.json");
}

function encryptedPath(siteId: string, relativePath: string): string {
  const safe = relativePath.replace(/^\/+/, "");
  return path.join(siteDir(siteId), "enc", `${safe}.enc`);
}

function ensureSiteDir(siteId: string) {
  fs.mkdirSync(path.join(siteDir(siteId), "enc"), { recursive: true });
}

export function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] ?? "application/octet-stream";
}

function isAllowedPath(relativePath: string): boolean {
  const normalized = path.normalize(relativePath).replace(/^(\.\.(\/|\\|$))+/, "");
  if (normalized.includes("..")) return false;
  const ext = path.extname(normalized).toLowerCase();
  if (!ext) return normalized.endsWith("index") || !normalized.includes(".");
  return ALLOWED_EXTENSIONS.has(ext);
}

async function getGlobalUsedBytes(): Promise<number> {
  const db = getDb();
  const result = await db
    .select({ total: sql<number>`coalesce(sum(${schema.sites.storageUsed}), 0)` })
    .from(schema.sites);
  return result[0]?.total ?? 0;
}

export async function checkQuota(opts: {
  siteId: string;
  ownerUserId?: string | null;
  guestSessionId?: string | null;
  newBytes: number;
  currentSiteBytes?: number;
}) {
  const { globalCap, guestQuota, userQuota } = await getStorageLimits();
  const globalUsed = await getGlobalUsedBytes();
  const currentSiteBytes = opts.currentSiteBytes ?? 0;
  const delta = opts.newBytes - currentSiteBytes;

  if (globalUsed + delta > globalCap) {
    throw new StorageError("Global storage cap reached (10 GB)", "GLOBAL_CAP");
  }

  const db = getDb();
  if (opts.guestSessionId) {
    const guest = await db.query.guestSessions.findFirst({
      where: eq(schema.guestSessions.id, opts.guestSessionId),
    });
    if (!guest) throw new StorageError("Guest session not found", "NOT_FOUND");
    if (guest.storageUsed + delta > guestQuota) {
      throw new StorageError(`Guest quota exceeded (${guestQuota / 1024 / 1024} MB)`, "GUEST_QUOTA");
    }
  }

  if (opts.ownerUserId) {
    const user = await db.query.users.findFirst({
      where: eq(schema.users.id, opts.ownerUserId),
    });
    if (!user) throw new StorageError("User not found", "NOT_FOUND");
    if (user.storageUsed + delta > user.storageQuota) {
      throw new StorageError("User storage quota exceeded", "USER_QUOTA");
    }
  }
}

export async function writeFile(
  siteId: string,
  relativePath: string,
  data: Buffer,
  opts: { ownerUserId?: string | null; guestSessionId?: string | null },
) {
  if (!isAllowedPath(relativePath)) {
    throw new StorageError(`File type not allowed: ${relativePath}`, "INVALID_FILE");
  }

  ensureSiteDir(siteId);
  const encPath = encryptedPath(siteId, relativePath);
  fs.mkdirSync(path.dirname(encPath), { recursive: true });
  const encrypted = encryptBuffer(siteId, data);
  fs.writeFileSync(encPath, encrypted);

  await updateMeta(siteId, relativePath, data.length);
  return data.length;
}

async function updateMeta(siteId: string, relativePath: string, size: number) {
  const metaFile = metaPath(siteId);
  let meta: Record<string, number> = {};
  if (fs.existsSync(metaFile)) {
    meta = JSON.parse(fs.readFileSync(metaFile, "utf-8"));
  }
  meta[relativePath] = size;
  fs.writeFileSync(metaFile, JSON.stringify(meta));
}

export async function readFile(siteId: string, relativePath: string): Promise<Buffer | null> {
  const encPath = encryptedPath(siteId, relativePath);
  if (!fs.existsSync(encPath)) return null;
  const encrypted = fs.readFileSync(encPath);
  return decryptBuffer(siteId, encrypted);
}

export async function listFiles(siteId: string): Promise<string[]> {
  const metaFile = metaPath(siteId);
  if (!fs.existsSync(metaFile)) return [];
  const meta: Record<string, number> = JSON.parse(fs.readFileSync(metaFile, "utf-8"));
  return Object.keys(meta);
}

export async function getSiteTotalBytes(siteId: string): Promise<number> {
  const metaFile = metaPath(siteId);
  if (!fs.existsSync(metaFile)) return 0;
  const meta: Record<string, number> = JSON.parse(fs.readFileSync(metaFile, "utf-8"));
  return Object.values(meta).reduce((a, b) => a + b, 0);
}

export async function clearSiteFiles(siteId: string) {
  const dir = siteDir(siteId);
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export async function deployHtml(
  siteId: string,
  html: string,
  opts: { ownerUserId?: string | null; guestSessionId?: string | null },
) {
  const data = Buffer.from(html, "utf-8");
  const currentBytes = await getSiteTotalBytes(siteId);
  await checkQuota({
    siteId,
    ...opts,
    newBytes: data.length,
    currentSiteBytes: currentBytes,
  });

  await clearSiteFiles(siteId);
  ensureSiteDir(siteId);
  await writeFile(siteId, "index.html", data, opts);
  const totalBytes = await getSiteTotalBytes(siteId);
  await recordDeploy(siteId, totalBytes, opts);
  return totalBytes;
}

export async function deployZip(
  siteId: string,
  zipBuffer: Buffer,
  opts: { ownerUserId?: string | null; guestSessionId?: string | null },
) {
  const zip = new AdmZip(zipBuffer);
  const entries = zip.getEntries();
  let totalUncompressed = 0;
  const files: { path: string; data: Buffer }[] = [];

  for (const entry of entries) {
    if (entry.isDirectory) continue;
    const entryName = entry.entryName.replace(/\\/g, "/");
    if (!isAllowedPath(entryName)) {
      throw new StorageError(`Disallowed file in zip: ${entryName}`, "INVALID_FILE");
    }
    const data = entry.getData();
    totalUncompressed += data.length;
    if (totalUncompressed > 50 * 1024 * 1024) {
      throw new StorageError("Zip bomb protection: uncompressed size too large", "ZIP_BOMB");
    }
    files.push({ path: entryName, data });
  }

  const currentBytes = await getSiteTotalBytes(siteId);
  await checkQuota({
    siteId,
    ...opts,
    newBytes: totalUncompressed,
    currentSiteBytes: currentBytes,
  });

  await clearSiteFiles(siteId);
  ensureSiteDir(siteId);

  for (const file of files) {
    await writeFile(siteId, file.path, file.data, opts);
  }

  const totalBytes = await getSiteTotalBytes(siteId);
  await recordDeploy(siteId, totalBytes, opts);
  return totalBytes;
}

async function recordDeploy(
  siteId: string,
  totalBytes: number,
  opts: { ownerUserId?: string | null; guestSessionId?: string | null },
) {
  const db = getDb();
  const now = new Date();
  const site = await db.query.sites.findFirst({ where: eq(schema.sites.id, siteId) });
  if (!site) return;

  const delta = totalBytes - site.storageUsed;

  await db
    .update(schema.sites)
    .set({ storageUsed: totalBytes, updatedAt: now })
    .where(eq(schema.sites.id, siteId));

  await db.insert(schema.deployments).values({
    id: nanoid(),
    siteId,
    sizeBytes: totalBytes,
    deployedAt: now,
  });

  await db.insert(schema.storageLedger).values({
    id: nanoid(),
    siteId,
    userId: opts.ownerUserId ?? null,
    guestSessionId: opts.guestSessionId ?? null,
    deltaBytes: delta,
    reason: "deploy",
    createdAt: now,
  });

  if (opts.ownerUserId) {
    await db
      .update(schema.users)
      .set({ storageUsed: sql`${schema.users.storageUsed} + ${delta}` })
      .where(eq(schema.users.id, opts.ownerUserId));
  }

  if (opts.guestSessionId) {
    await db
      .update(schema.guestSessions)
      .set({ storageUsed: sql`${schema.guestSessions.storageUsed} + ${delta}` })
      .where(eq(schema.guestSessions.id, opts.guestSessionId));
  }
}

export async function resolveSiteFile(
  siteId: string,
  requestPath: string,
): Promise<{ data: Buffer; mime: string } | null> {
  const clean = requestPath.replace(/^\/+/, "") || "index.html";
  let data = await readFile(siteId, clean);
  if (!data && !clean.includes(".")) {
    data = await readFile(siteId, path.join(clean, "index.html"));
    if (data) {
      return { data, mime: "text/html" };
    }
    data = await readFile(siteId, "index.html");
    if (data) return { data, mime: "text/html" };
  }
  if (!data) return null;
  return { data, mime: getMimeType(clean) };
}
