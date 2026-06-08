#!/usr/bin/env node
/**
 * Deploy hitmeup to Coolify (personal project) + Cloudflare DNS on chessonchain.online
 *
 * Usage:
 *   node scripts/deploy-coolify.mjs --dns-only
 *   node scripts/deploy-coolify.mjs
 *   node scripts/deploy-coolify.mjs --image ghcr.io/david-glitc/hitmeup:latest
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
const PUBLIC_URL = (process.env.HITMEUP_PUBLIC_URL ?? "https://hitmeup.chessonchain.online").trim();
const VPS_IP = (process.env.CLOUDFLARE_DEFAULT_IP ?? "109.205.181.119").trim();
const PROJECT_UUID = process.env.COOLIFY_PERSONAL_PROJECT_UUID ?? "qak4ll4915b0ri9gj8a57ztu";
const SERVER_UUID = process.env.COOLIFY_SERVER_UUID ?? "goyjivzepwvgk2egci5nms3i";
const APP_NAME = process.env.HITMEUP_COOLIFY_NAME ?? "hitmeup";
const IMAGE = process.argv.find((a) => a.startsWith("--image="))?.split("=")[1]
  ?? process.env.HITMEUP_IMAGE
  ?? "ghcr.io/david-glitc/hitmeup:latest";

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
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) throw new Error(`${path} ${res.status}: ${JSON.stringify(body)}`);
  return body;
}

function runDns() {
  const script = join(chessonchain, "scripts/cloudflare-dns.mjs");
  const envFile = join(chessonchain, ".env.local");
  for (const sub of ["hitmeup", "*"]) {
    const args =
      sub === "*"
        ? ["--env-file", envFile, script, "upsert", "*", VPS_IP, "--proxied"]
        : ["--env-file", envFile, script, "upsert", sub, VPS_IP, "--proxied"];
    console.log(`DNS: ${sub}.chessonchain.online → ${VPS_IP}`);
    const r = spawnSync("node", args, { cwd: chessonchain, stdio: "inherit", env: process.env });
    if (r.status !== 0) {
      console.warn(`DNS upsert for ${sub} failed (token may be IP-restricted). Add manually in Cloudflare:`);
      console.warn(`  Type A  Name ${sub}  Content ${VPS_IP}  Proxied`);
    }
  }
}

async function findExisting() {
  const list = await coolify("/applications");
  return list.find((a) => a.name === APP_NAME || a.fqdn?.includes("hitmeup.chessonchain.online"));
}

async function setEnv(appUuid, key, value) {
  await coolify(`/applications/${appUuid}/envs`, {
    method: "POST",
    body: JSON.stringify({ key, value, is_preview: false, is_build_time: false }),
  }).catch(async () => {
    const envs = await coolify(`/applications/${appUuid}/envs`);
    const existing = envs.find((e) => e.key === key);
    if (existing) {
      await coolify(`/applications/${appUuid}/envs/${existing.uuid}`, {
        method: "PATCH",
        body: JSON.stringify({ key, value, is_preview: false, is_build_time: false }),
      });
    }
  });
}

async function configureApp(appUuid) {
  const secrets = {
    APP_URL: PUBLIC_URL,
    PLATFORM_HOST: "hitmeup.chessonchain.online",
    SITE_DOMAIN: "chessonchain.online",
    NEXT_PUBLIC_PLATFORM_HOST: "hitmeup.chessonchain.online",
    NEXT_PUBLIC_SITE_DOMAIN: "chessonchain.online",
    NODE_ENV: "production",
    DATA_DIR: "/data",
    DATABASE_PATH: "/data/hitmeup.db",
    PORT: "3000",
  };

  if (!process.env.SESSION_SECRET) {
    secrets.SESSION_SECRET = randomBytes(32).toString("hex");
    console.log("Generated SESSION_SECRET (save this):", secrets.SESSION_SECRET);
  } else {
    secrets.SESSION_SECRET = process.env.SESSION_SECRET;
  }

  if (!process.env.ENCRYPTION_KEY) {
    secrets.ENCRYPTION_KEY = randomBytes(32).toString("hex");
    console.log("Generated ENCRYPTION_KEY (save this):", secrets.ENCRYPTION_KEY);
  } else {
    secrets.ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;
  }

  secrets.CRON_SECRET = process.env.CRON_SECRET ?? randomBytes(16).toString("hex");
  secrets.MASTER_ADMIN_EMAIL = process.env.MASTER_ADMIN_EMAIL ?? "david@chessonchain.online";

  for (const [key, value] of Object.entries(secrets)) {
    await setEnv(appUuid, key, value);
  }

  await coolify(`/applications/${appUuid}`, {
    method: "PATCH",
    body: JSON.stringify({
      domains: PUBLIC_URL.replace(/\/$/, ""),
      health_check_enabled: true,
      health_check_path: "/",
      health_check_port: "3000",
      limits_memory: "768m",
      limits_cpus: "1.0",
    }),
  }).catch((e) => console.warn("PATCH app:", e.message));

  await coolify(`/applications/${appUuid}/restart`, { method: "POST", body: "{}" });
}

async function ensureStorage(appUuid) {
  const storages = await coolify(`/applications/${appUuid}/storages`).catch(() => null);
  const hasData = storages?.persistent_storages?.some((s) => s.mount_path === "/data");
  if (!hasData) {
    await coolify(`/applications/${appUuid}/storages`, {
      method: "POST",
      body: JSON.stringify({
        type: "persistent",
        name: "hitmeup-data",
        mount_path: "/data",
      }),
    }).catch((e) => console.warn("Storage create:", e.message));
  }
}

async function deploy() {
  const existing = await findExisting();
  if (existing) {
    console.log(`App exists: ${existing.name} (${existing.uuid})`);
    await configureApp(existing.uuid);
    await ensureStorage(existing.uuid);
    await coolify(`/applications/${existing.uuid}/restart`, { method: "POST", body: "{}" });
    return existing.uuid;
  }

  const useGit = process.argv.includes("--git") || !process.argv.find((a) => a.startsWith("--image="));
  if (useGit) {
    const body = {
      project_uuid: PROJECT_UUID,
      server_uuid: SERVER_UUID,
      environment_name: "production",
      environment_uuid: "fyrruzibpggdfy1no50n16o1",
      name: APP_NAME,
      description: "hitmeup static site hoster",
      git_repository: "https://github.com/David-glitc/hitmeup",
      git_branch: "main",
      build_pack: "dockerfile",
      ports_exposes: "3000",
      domains: PUBLIC_URL.replace(/\/$/, ""),
      is_auto_deploy_enabled: true,
      limits_memory: "768m",
      limits_cpus: "1.0",
    };
    const created = await coolify("/applications/public", {
      method: "POST",
      body: JSON.stringify(body),
    });
    console.log("Created git application:", created.uuid);
    await configureApp(created.uuid);
    await ensureStorage(created.uuid);
    return created.uuid;
  }

  const [imageName, imageTag = "latest"] = IMAGE.split(":");
  const body = {
    project_uuid: PROJECT_UUID,
    server_uuid: SERVER_UUID,
    environment_name: "production",
    name: APP_NAME,
    description: "hitmeup static site hoster",
    docker_registry_image_name: imageName,
    docker_registry_image_tag: imageTag,
    ports_exposes: "3000",
    instant_deploy: true,
    domains: PUBLIC_URL.replace(/\/$/, ""),
  };

  const created = await coolify("/applications/dockerimage", {
    method: "POST",
    body: JSON.stringify(body),
  });
  console.log("Created application:", created.uuid);
  await configureApp(created.uuid);
  await ensureStorage(created.uuid);
  return created.uuid;
}

const dnsOnly = process.argv.includes("--dns-only");
runDns();
if (!dnsOnly) {
  const uuid = await deploy();
  console.log(`
hitmeup deploy queued on Coolify.

URL: ${PUBLIC_URL}
App UUID: ${uuid}
Image: ${IMAGE}

Verify:
  dig +short hitmeup.chessonchain.online
  curl -sI ${PUBLIC_URL}
`);
}
