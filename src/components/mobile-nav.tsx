"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CalendarClock,
  Compass,
  Map,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";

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
    { href: "/calendar", label: ui.navCalendar, icon: CalendarClock },
    { href: "/team", label: ui.navTeam, icon: Users },
    { href: "/tools", label: ui.navTools, icon: Wrench },
    { href: "/cities", label: ui.navCities, icon: BarChart3 },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-20px_rgb(0_0_0/0.25)] backdrop-blur xl:hidden">
      <div className="grid grid-cols-7">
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
                "relative flex flex-col items-center gap-1 whitespace-nowrap py-2.5 text-[11px] font-medium text-muted-foreground transition-[background-color,color] duration-150",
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
