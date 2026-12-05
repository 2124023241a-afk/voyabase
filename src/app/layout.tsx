import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { headers } from "next/headers";
import { connection } from "next/server";
import { ErrorBoundary } from "@/components/error-boundary";
import { ErrorReporter } from "@/components/error-reporter";
import { LiveClockProvider } from "@/lib/live-clock";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { CookieConsent } from "@/components/cookie-consent";
import { ToastProvider } from "@/components/toast";
import { appBaseUrl } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(appBaseUrl()),
  title: "Voyabase | Travel Operating Base",
  description:
    "Your travel operating base. Stays, visa compliance, multi-currency finance and timezone-aware collaboration in one workbench.",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: "Voyabase",
    title: "Voyabase | Travel Operating Base",
    description:
      "Stays, visa compliance, multi-currency finance and timezone-aware collaboration in one local-first workbench.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Voyabase | Travel Operating Base",
    description:
      "A local-first workbench for life across borders: stays, visas, taxes and money.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Voyabase",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f766e",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  const nonce = (await headers()).get("x-nonce") ?? "";
  return (
    <html
      lang="zh-CN"
      data-scroll-behavior="smooth"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="csp-nonce" content={nonce} />
      </head>
      <body className="min-h-full flex flex-col">
        <ServiceWorkerRegister />
        <ErrorReporter />
        <ErrorBoundary>
          <ToastProvider>
            <LiveClockProvider>{children}</LiveClockProvider>
          </ToastProvider>
        </ErrorBoundary>
        <CookieConsent />
      </body>
    </html>
  );
}
