"use client";

import { useMemo } from "react";
import {
  BedDouble,
  Bus,
  CalendarClock,
  Coffee,
  Gauge,
  MapPin,
  Sun,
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
import {
  countryName,
  localizeCityName,
  localizeSeason,
} from "@/lib/localize";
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
  const guide = useMemo(() => getLocationGuide(stay, language), [stay, language]);

  return (
    <section className="rounded-md border border-border bg-card shadow-card">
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
              {localizeCityName(guide.city, language)},{" "}
              {countryName(guide.countryCode, language)}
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

        {guide.snapshot && (
          <div className="mt-4 grid gap-3 rounded-md border border-border bg-muted/30 p-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-start gap-2">
              <Wallet className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs font-medium">{ui.contentCost}</p>
                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {guide.snapshot.costIndex}{ui.contentOutOf100} · ${guide.snapshot.monthlyBudgetUsd}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Gauge className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs font-medium">{ui.contentInternet}</p>
                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {guide.snapshot.internetScore}{ui.contentOutOf100}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Sun className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs font-medium">{ui.contentBestSeason}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {localizeSeason(guide.snapshot.bestSeason, language)}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CalendarClock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs font-medium">{ui.contentTimezone}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {guide.snapshot.timezone}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2 sm:col-span-2 lg:col-span-1">
              <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs font-medium">{ui.contentVibe}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {guide.snapshot.vibe} · {ui.contentRecommendedStay}:{" "}
                  {guide.snapshot.recommendedStay}
                </p>
              </div>
            </div>
          </div>
        )}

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
