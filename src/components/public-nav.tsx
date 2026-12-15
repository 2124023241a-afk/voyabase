"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Compass,
  Handshake,
  Menu,
  Tags,
  Wrench,
  X,
} from "lucide-react";

import { messages } from "@/lib/i18n";
import type { Language } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PublicNav({ language }: { language: Language }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ui = messages(language);
  const links = [
    { href: "/tools", label: ui.navTools, icon: Wrench, active: pathname.startsWith("/tools") },
    {
      href: "/cities",
      label: ui.navCities,
      icon: Building2,
      active: pathname.startsWith("/cities") || pathname.startsWith("/compare"),
    },
    { href: "/pricing", label: ui.pricing, icon: Tags, active: pathname.startsWith("/pricing") },
    {
      href: "/partners",
      label: ui.navPartners,
      icon: Handshake,
      active: pathname.startsWith("/partners"),
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/88 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-card">
            <Compass className="size-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold leading-none tracking-tight">
              Voyabase
            </span>
            <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground sm:block">
              Travel operations
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Public">
          {links.map((link) => (
            <Link
              key={link.href}
              href={`${link.href}?lang=${language}`}
              aria-current={link.active ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground",
                link.active && "bg-muted text-foreground",
              )}
            >
              <link.icon className="size-3.5" />
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-xs font-medium text-primary-foreground shadow-sm transition-[background-color,transform] hover:bg-primary/90 active:translate-y-px"
          >
            {ui.workbench}
            <ArrowUpRight className="size-3.5" />
          </Link>
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-md border border-input bg-card text-foreground md:hidden"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            onClick={() => setOpen((current) => !current)}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          className="border-t border-border bg-card px-4 py-3 md:hidden"
          aria-label="Public mobile"
        >
          <div className="mx-auto grid max-w-7xl gap-1 sm:px-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={`${link.href}?lang=${language}`}
                onClick={() => setOpen(false)}
                aria-current={link.active ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground",
                  link.active && "bg-accent text-accent-foreground",
                )}
              >
                <span className="flex items-center gap-2">
                  <link.icon className="size-4" />
                  {link.label}
                </span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
