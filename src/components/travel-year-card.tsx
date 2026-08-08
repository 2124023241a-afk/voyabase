"use client";

import {
  CalendarDays,
  Crown,
  Flag,
  MapPin,
  MoonStar,
  Plane,
} from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { messages } from "@/lib/i18n";
import { countryName, localizeCityName } from "@/lib/localize";
import type { Plan } from "@/lib/plan";
import { daysBetween } from "@/lib/stay-utils";
import type { Language, Stay } from "@/lib/types";

interface TravelYearCardProps {
  stays: Stay[];
  language: Language;
  today: string;
  plan: Plan;
  onUpgrade: () => void;
}

export function TravelYearCard({
  stays,
  language,
  today,
  plan,
  onUpgrade,
}: TravelYearCardProps) {
  const ui = messages(language);

  const stats = useMemo(() => {
    const yearStart = `${today.slice(0, 4)}-01-01`;
    const countries = new Set<string>();
    const cities = new Set<string>();
    let nights = 0;
    const nightsByCity = new Map<
      string,
      { city: string; countryCode: string; nights: number }
    >();

    for (const stay of stays) {
      const code = stay.countryCode.toUpperCase();
      countries.add(code);
      const cityKey = `${stay.city.trim().toLowerCase()}::${code}`;
      if (!cities.has(cityKey)) cities.add(cityKey);

      const start = stay.startDate < yearStart ? yearStart : stay.startDate;
      const end = stay.endDate > today ? today : stay.endDate;
      if (start <= end) {
        const stayNights = daysBetween(start, end) + 1;
        nights += stayNights;
        const entry = nightsByCity.get(cityKey) ?? {
          city: stay.city,
          countryCode: code,
          nights: 0,
        };
        entry.nights += stayNights;
        nightsByCity.set(cityKey, entry);
      }
    }

    const topCities = Array.from(nightsByCity.values())
      .sort((a, b) => b.nights - a.nights)
      .slice(0, 5);
    const planned = stays
      .filter((stay) => stay.startDate > today)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 3);

    return {
      countries: countries.size,
      cities: cities.size,
      nights,
      topCities,
      planned,
    };
  }, [stays, today]);

  return (
    <section className="rounded-md border border-border bg-card p-4 shadow-card">
      <div className="flex items-center gap-2">
        <Plane className="size-4 text-muted-foreground" />
        <p className="text-xs font-medium text-muted-foreground">
          {ui.travelYear}
        </p>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {ui.travelYearHint}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-md border border-border bg-muted/30 p-2.5">
          <Flag className="size-3.5 text-muted-foreground" />
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {stats.countries}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {ui.travelCountries}
          </p>
        </div>
        <div className="rounded-md border border-border bg-muted/30 p-2.5">
          <MoonStar className="size-3.5 text-muted-foreground" />
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {stats.nights}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {ui.travelNights}
          </p>
        </div>
        <div className="rounded-md border border-border bg-muted/30 p-2.5">
          <MapPin className="size-3.5 text-muted-foreground" />
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {stats.cities}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {ui.travelCities}
          </p>
        </div>
        <div className="rounded-md border border-border bg-muted/30 p-2.5">
          <CalendarDays className="size-3.5 text-muted-foreground" />
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {stats.planned.length}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {ui.travelPlanned}
          </p>
        </div>
      </div>

      {plan === "pro" && stats.topCities.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.travelTopDestinations}
          </p>
          <ul className="mt-2 space-y-1.5">
            {stats.topCities.map((item) => (
              <li
                key={`${item.city}::${item.countryCode}`}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="min-w-0 truncate font-medium">
                  {localizeCityName(item.city, language)},{" "}
                  {countryName(item.countryCode, language)}
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {item.nights} {ui.nights}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {plan === "pro" && stats.planned.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.travelComingUp}
          </p>
          <ul className="mt-2 space-y-1.5">
            {stats.planned.map((stay) => (
              <li
                key={stay.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="min-w-0 truncate font-medium">
                  {localizeCityName(stay.city, language)},{" "}
                  {countryName(stay.countryCode, language)}
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {daysBetween(today, stay.startDate)} {ui.days}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {plan !== "pro" && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3 w-full whitespace-normal leading-4"
          onClick={onUpgrade}
        >
          <Crown className="size-4" />
          {ui.travelProTeaser}
        </Button>
      )}
    </section>
  );
}
