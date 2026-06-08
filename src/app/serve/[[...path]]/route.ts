import { eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { resolveSiteFile } from "@/lib/storage";

async function findSiteByHost(host: string) {
  const db = getDb();
  const cleanHost = host.split(":")[0];

  if (cleanHost.endsWith(`.${config.siteDomain}`)) {
    const slug = cleanHost.replace(`.${config.siteDomain}`, "");
    if (slug && slug !== "hitmeup" && slug !== "www") {
      return db.query.sites.findFirst({ where: eq(schema.sites.slug, slug) });
    }
  }

  if (cleanHost.includes(".localhost")) {
    const slug = cleanHost.replace(".localhost", "");
    if (slug) {
      return db.query.sites.findFirst({ where: eq(schema.sites.slug, slug) });
    }
  }

  const customDomain = await db.query.customDomains.findFirst({
    where: or(
      eq(schema.customDomains.domain, cleanHost),
      eq(schema.customDomains.domain, `www.${cleanHost}`),
    ),
  });

  if (customDomain?.verified) {
    return db.query.sites.findFirst({ where: eq(schema.sites.id, customDomain.siteId) });
  }

  return null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path?: string[] }> },
) {
  const headersList = await headers();
  const host = headersList.get("x-hitmeup-host") ?? headersList.get("host") ?? "";
  const { path: pathSegments } = await params;
  const requestPath = "/" + (pathSegments?.join("/") ?? "");

  const site = await findSiteByHost(host);
  if (!site) {
    return new NextResponse("Site not found", { status: 404 });
  }

  const db = getDb();
  await db
    .update(schema.sites)
    .set({ requestCount: site.requestCount + 1 })
    .where(eq(schema.sites.id, site.id));

  const file = await resolveSiteFile(site.id, requestPath);
  if (!file) {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
