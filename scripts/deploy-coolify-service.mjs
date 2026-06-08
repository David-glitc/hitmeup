#!/usr/bin/env node
/**
 * Deploy hitmeup as Coolify Docker Compose service (personal project).
 * Build image on VPS first: docker build -t ghcr.io/david-glitc/hitmeup:latest .
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const root = dirname(fileURLToPath(import.meta.url));
const repo = join(root, "..");
const chessonchain = join(repo, "..", "chessonchain");

const COOLIFY_URL = (process.env.COOLIFY_URL ?? "https://coolify.chessonchain.online").replace(/\/$/, "");
const PUBLIC_URL = "https://hitmeup.chessonchain.online";
const VPS_IP = process.env.CLOUDFLARE_DEFAULT_IP ?? "109.205.181.119";
const PROJECT_UUID = "qak4ll4915b0ri9gj8a57ztu";
const SERVER_UUID = "goyjivzepwvgk2egci5nms3i";
const SERVICE_NAME = "hitmeup";

function loadToken() {
  if (process.env.COOLIFY_TOKEN?.trim()) return process.env.COOLIFY_TOKEN.trim();
  const f = join(process.env.HOME ?? "", ".config/chessonchain/coolify.env");
  const text = readFileSync(f, "utf8");
  const m = text.match(/^COOLIFY_TOKEN=(.*)$/m) || text.match(/^(\d+\|[^\s]+)/m);
  if (!m) throw new Error("COOLIFY_TOKEN missing");
  return m[1].trim().replace(/^["']|["']$/g, "");
}

async function coolify(path, opts = {}) {
  const res = await fetch(`${COOLIFY_URL}/api/v1${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${loadToken()}`,
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(opts.headers ?? {}),
    },
  });
  const text = await res.text();
  let body;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!res.ok) throw new Error(`${path} ${res.status}: ${JSON.stringify(body)}`);
  return body;
}

function runDns() {
  const script = join(chessonchain, "scripts/cloudflare-dns.mjs");
  const envFile = join(chessonchain, ".env.local");
  for (const sub of ["hitmeup", "*"]) {
    spawnSync("node", ["--env-file", envFile, script, "upsert", sub, VPS_IP, "--proxied"], {
      cwd: chessonchain, stdio: "inherit",
    });
  }
}

function encodeCompose() {
  let raw = readFileSync(join(repo, "docker-compose.coolify.yml"), "utf8");
  const secrets = {
    SESSION_SECRET: process.env.SESSION_SECRET ?? randomBytes(32).toString("hex"),
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY ?? randomBytes(32).toString("hex"),
    CRON_SECRET: process.env.CRON_SECRET ?? randomBytes(16).toString("hex"),
    MASTER_ADMIN_EMAIL: process.env.MASTER_ADMIN_EMAIL ?? "david@chessonchain.online",
  };
  for (const [k, v] of Object.entries(secrets)) {
    raw = raw.replace(`\${${k}}`, v);
    if (k === "SESSION_SECRET" || k === "ENCRYPTION_KEY") {
      console.log(`${k}=`, v);
    }
  }
  return Buffer.from(raw, "utf8").toString("base64");
}

async function findExisting() {
  const list = await coolify("/services");
  return list.find((s) => s.name === SERVICE_NAME);
}

async function deploy() {
  const existing = await findExisting();
  if (existing) {
    console.log(`Service exists: ${existing.uuid}`);
    await coolify(`/services/${existing.uuid}/start`, { method: "POST", body: "{}" });
    return existing.uuid;
  }

  const body = {
    name: SERVICE_NAME,
    description: "hitmeup static site hoster",
    project_uuid: PROJECT_UUID,
    server_uuid: SERVER_UUID,
    environment_name: "production",
    destination_uuid: "0",
    instant_deploy: true,
    docker_compose_raw: encodeCompose(),
    urls: [{ name: "hitmeup", url: PUBLIC_URL }],
  };

  const created = await coolify("/services", { method: "POST", body: JSON.stringify(body) });
  console.log("Created service:", created.uuid);
  return created.uuid;
}

if (!process.argv.includes("--skip-dns")) runDns();
const uuid = await deploy();
console.log(`\nhitmeup service: ${uuid}\nURL: ${PUBLIC_URL}\n`);
