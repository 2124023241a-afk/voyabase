"use client";

import {
  BedDouble,
  Bus,
  CalendarClock,
  Coffee,
  MapPin,
  ShieldCheck,
  Utensils,
  Wallet,
  Wifi,
} from "lucide-react";

import {
  getLocationGuide,
  type LocationTopicId,
} from "@/lib/location-guides";
import { messages } from "@/lib/i18n";
import type { Language, Stay } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

const TOPIC_ICONS: Record<LocationTopicId, typeof MapPin> = {
  accommodation: BedDouble,
  coworking: Coffee,
  connectivity: Wifi,
  transport: Bus,
  food: Utensils,
  healthSafety: ShieldCheck,
  moneyTips: Wallet,
};

export function LocationGuidePanel({
  stay,
  language,
  context = "current",
}: {
  stay: Stay;
  language: Language;
  context?: "current" | "next" | "recent";
}) {
  const ui = messages(language);
  const guide = getLocationGuide(stay, language);

  return (
    <section className="mb-6 rounded-md border border-border bg-card shadow-card">
      <div className="border-b border-border px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold">{ui.cityGuide}</h2>
              <Badge
                variant={
                  context === "next"
                    ? "upcoming"
                    : context === "recent"
                      ? "ended"
                      : "active"
                }
              >
                {context === "next"
                  ? ui.nextStay
                  : context === "recent"
                    ? ui.recentStay
                    : ui.activeNow}
              </Badge>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5" />
              {guide.city}, {guide.country}
            </p>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarClock className="size-3.5" />
            {ui.cityGuideUpdated} {guide.updatedAt}
          </p>
        </div>
      </div>

      <div className="p-4">
        <p className="text-sm text-muted-foreground">{guide.summary}</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {guide.topics.map((topic) => {
            const Icon = TOPIC_ICONS[topic.id];
            return (
              <div
                key={topic.id}
                className="rounded-md border border-border bg-muted/30 p-3"
              >
                <div className="flex items-center gap-2">
                  <Icon className="size-4 text-accent-foreground" />
                  <p className="text-xs font-semibold">{topic.title}</p>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {topic.items.map((item, index) => (
                    <li
                      key={`${topic.id}-${index}`}
                      className="text-xs leading-relaxed text-muted-foreground"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          {ui.cityGuideHint} {guide.disclaimer}
        </p>
      </div>
    </section>
  );
}
