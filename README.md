# hitmeup

Static HTML site hoster with green/black dashboard, encrypted storage, and USDC payments.

## Quick start

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

Open http://localhost:3000

## Features

- **Guest tier**: 2MB free, no signup — paste HTML or upload zip at `/try`
- **Account**: $5 USDC → email/password, 50MB storage
- **Custom domain**: $10 USDC lifetime
- **Master admin**: storage management, payment approval, user quotas
- **Encrypted files** at rest (AES-256-GCM per site)
- **Subdomain hosting**: `{slug}.chessonchain.online`

## Production (Coolify / VPS)

```bash
docker build -t hitmeup .
docker run -p 3000:3000 -v hitmeup-data:/data \
  -e SESSION_SECRET=... \
  -e ENCRYPTION_KEY=... \
  -e MASTER_ADMIN_EMAIL=... \
  -e APP_URL=https://hitmeup.chessonchain.online \
  -e PLATFORM_HOST=hitmeup.chessonchain.online \
  -e SITE_DOMAIN=chessonchain.online \
  hitmeup
```

### DNS

- `hitmeup.chessonchain.online` → VPS IP
- `*.chessonchain.online` → VPS IP (wildcard for user subdomains)

### Cron (payment verification)

```bash
curl -H "x-cron-secret: $CRON_SECRET" https://hitmeup.chessonchain.online/api/cron/verify-payments

## Coolify deploy (VPS)

```bash
node scripts/deploy-coolify.mjs --dns-only   # Cloudflare DNS
node scripts/deploy-coolify.mjs              # DNS + Coolify app
```
```

Run every 2 minutes via Coolify cron or system timer.

## Environment

See `.env.example` for all variables.
