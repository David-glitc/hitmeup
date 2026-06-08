import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { siteUrl } from "@/lib/config";
import { getDb, schema } from "@/lib/db";
import { deployHtml, deployZip, StorageError } from "@/lib/storage";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await getSession();
  const db = getDb();

  const site = await db.query.sites.findFirst({ where: eq(schema.sites.id, id) });
  if (!site) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  const isOwner =
    (session.userId && site.ownerUserId === session.userId) ||
    (session.guestId && site.guestSessionId === session.guestId);

  if (!isOwner) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const opts = {
    ownerUserId: site.ownerUserId,
    guestSessionId: site.guestSessionId,
  };

  try {
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const zipFile = form.get("zip") as File | null;
      if (!zipFile) {
        return NextResponse.json({ error: "No zip file provided" }, { status: 400 });
      }
      const buffer = Buffer.from(await zipFile.arrayBuffer());
      await deployZip(site.id, buffer, opts);
    } else {
      const body = await request.json();
      if (!body.html) {
        return NextResponse.json({ error: "No HTML provided" }, { status: 400 });
      }
      await deployHtml(site.id, body.html, opts);
    }

    return NextResponse.json({ url: siteUrl(site.slug), slug: site.slug });
  } catch (err) {
    if (err instanceof StorageError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
    }
    throw err;
  }
}
