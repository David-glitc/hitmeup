export const SITE_DOMAIN =
  process.env.NEXT_PUBLIC_SITE_DOMAIN ??
  process.env.SITE_DOMAIN ??
  "chessonchain.online";

export const PLATFORM_HOST =
  process.env.NEXT_PUBLIC_PLATFORM_HOST ??
  process.env.PLATFORM_HOST ??
  "hitmeup.chessonchain.online";

export function siteHost(slug: string): string {
  return `${slug}.${SITE_DOMAIN}`;
}
