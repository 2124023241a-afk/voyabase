import Link from "next/link";
import { ArrowUpRight, Compass } from "lucide-react";

import { PublicNav } from "@/components/public-nav";
import type { Language } from "@/lib/types";
import { messages } from "@/lib/i18n";

export function PublicSiteShell({
  language = "en",
  children,
}: {
  language?: Language;
  children: React.ReactNode;
}) {
  const ui = messages(language);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <PublicNav language={language} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        {children}
      </main>

      <footer className="border-t border-border bg-card/55 px-4 py-10 sm:px-6">
        <div className="mx-auto grid w-full max-w-7xl gap-8 md:grid-cols-[1.4fr_1fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Compass className="size-4" />
              </span>
              <span className="text-sm font-semibold">Voyabase</span>
            </Link>
            <p className="mt-4 max-w-xl text-xs leading-relaxed text-muted-foreground">
              {ui.toolDisclaimer}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <Link
              href={`/tools?lang=${language}`}
              className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
            >
              {ui.navTools}
              <ArrowUpRight className="size-3" />
            </Link>
            <Link
              href={`/pricing?lang=${language}`}
              className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground"
            >
              {ui.pricing}
              <ArrowUpRight className="size-3" />
            </Link>
            <Link
              href="/privacy"
              className="font-medium text-muted-foreground hover:text-foreground"
            >
              {ui.privacyPolicy}
            </Link>
            <Link
              href="/terms"
              className="font-medium text-muted-foreground hover:text-foreground"
            >
              {ui.termsOfService}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
