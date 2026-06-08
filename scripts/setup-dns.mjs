#!/usr/bin/env node
/**
 * Add hitmeup DNS on chessonchain.online (run from a machine allowed by Cloudflare token IP list).
 *
 *   cd ../chessonchain && node --env-file=.env.local ../hitmeup/scripts/setup-dns.mjs
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const chessonchain = join(root, "..", "..", "chessonchain");
const script = join(chessonchain, "scripts/cloudflare-dns.mjs");
const envFile = join(chessonchain, ".env.local");
const ip = process.env.CLOUDFLARE_DEFAULT_IP ?? "109.205.181.119";

const records = [
  ["hitmeup", ip, "Platform dashboard"],
  ["*", ip, "Wildcard user subdomains"],
];

let ok = true;
for (const [sub, target, label] of records) {
  console.log(`\n→ ${label}: ${sub}.chessonchain.online`);
  const r = spawnSync(
    "node",
    ["--env-file", envFile, script, "upsert", sub, target, "--proxied"],
    { cwd: chessonchain, stdio: "inherit" },
  );
  if (r.status !== 0) ok = false;
}

if (!ok) {
  console.log(`
Manual Cloudflare setup (chessonchain.online zone):
  Type A  Name hitmeup   Content ${ip}  Proxied
  Type A  Name *         Content ${ip}  Proxied

Verify:
  dig +short hitmeup.chessonchain.online
`);
  process.exit(1);
}

console.log("\nDNS OK. Verify: dig +short hitmeup.chessonchain.online");
