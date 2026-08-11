import Link from "next/link";
import { Compass, Handshake, Wrench } from "lucide-react";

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
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-md bg-foreground text-background">
              <Compass className="size-4" />
            </div>
            <span className="text-sm font-semibold">Voyabase</span>
          </Link>
          <nav className="flex items-center gap-1">
            <Link
              href="/tools"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground sm:inline-flex"
            >
              <Wrench className="size-3.5" />
              {ui.navTools}
            </Link>
            <Link
              href="/pricing"
              className="hidden whitespace-nowrap rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground sm:inline-block"
            >
              {ui.pricing}
            </Link>
            <Link
              href="/partners"
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-foreground sm:inline-flex"
            >
              <Handshake className="size-3.5" />
              {ui.navPartners}
            </Link>
            <Link
              href="/"
              className="whitespace-nowrap rounded-md border border-input bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              {ui.workbench}
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        {children}
      </main>

      <footer className="border-t border-border px-4 py-8">
        <p className="mx-auto max-w-6xl text-xs leading-relaxed text-muted-foreground">
          {ui.toolDisclaimer}
        </p>
      </footer>
    </div>
  );
}
