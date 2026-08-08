"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Compass, Map, Wallet, Wrench } from "lucide-react";

import { messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Language } from "@/lib/types";

export function MobileNav({ language }: { language: Language }) {
  const ui = messages(language);
  const pathname = usePathname();
  const items = [
    { href: "/", label: ui.navOverview, icon: Compass },
    { href: "/finance", label: ui.navFinance, icon: Wallet },
    { href: "/itinerary", label: ui.navItinerary, icon: Map },
    { href: "/tools", label: ui.navTools, icon: Wrench },
    { href: "/compare", label: ui.navCompare, icon: BarChart3 },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur md:hidden">
      <div className="grid grid-cols-5">
        {items.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors",
                active && "bg-accent text-accent-foreground",
              )}
            >
              <span
                className={cn(
                  "absolute top-0 h-0.5 w-8 rounded-full bg-accent-foreground transition-opacity",
                  active ? "opacity-100" : "opacity-0",
                )}
              />
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
