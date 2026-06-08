import { NextRequest, NextResponse } from "next/server";

const platformHost = (process.env.PLATFORM_HOST ?? "localhost:3000").replace(/^https?:\/\//, "");
const siteDomain = process.env.SITE_DOMAIN ?? "chessonchain.online";

const RESERVED_SUBDOMAINS = new Set([
  "www", "hitmeup", "coolify", "staging", "dev", "analytics", "play",
  "webtor", "beszel", "kuma", "sysmon", "mail", "api",
]);

export function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const hostname = host.split(":")[0];

  const isPlatform =
    host === platformHost ||
    host === "localhost:3000" ||
    host.startsWith("localhost:");

  const subdomain = hostname.endsWith(`.${siteDomain}`)
    ? hostname.replace(`.${siteDomain}`, "")
    : hostname.includes(".localhost")
      ? hostname.replace(".localhost", "")
      : "";

  const isReserved = RESERVED_SUBDOMAINS.has(subdomain);

  const isSubdomain =
    (hostname.endsWith(`.${siteDomain}`) || (hostname.includes(".localhost") && !isPlatform)) &&
    !isReserved;

  if (isSubdomain && !isPlatform) {
    const url = request.nextUrl.clone();
    url.pathname = `/serve${url.pathname}`;
    const response = NextResponse.rewrite(url);
    response.headers.set("x-hitmeup-host", host);
    return response;
  }

  if (host !== platformHost && host !== "localhost:3000" && !host.startsWith("localhost:")) {
    const url = request.nextUrl.clone();
    url.pathname = `/serve${url.pathname}`;
    const response = NextResponse.rewrite(url);
    response.headers.set("x-hitmeup-host", host);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api).*)"],
};
