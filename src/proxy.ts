import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const analyticsProvider = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER;
  const analyticsConnects: string[] = [];
  if (analyticsProvider === "plausible") {
    analyticsConnects.push("https://plausible.io");
  } else if (analyticsProvider === "umami") {
    const umamiUrl = process.env.NEXT_PUBLIC_UMAMI_URL;
    if (umamiUrl) {
      try {
        analyticsConnects.push(new URL(umamiUrl).origin);
      } catch {
        // Ignore malformed analytics URLs; the provider simply stays disabled.
      }
    }
  }
  const connectSources = [
    "'self'",
    "https://api.frankfurter.app",
    "https://*.supabase.co",
    "https://api.resend.com",
    ...analyticsConnects,
  ].join(" ");
  const cspHeader = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connectSources}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
    "worker-src 'self' blob:",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("Content-Security-Policy", cspHeader);
  return response;
}

export const config = {
  matcher: [
    {
      source:
        "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
