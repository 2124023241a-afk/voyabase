"use client";

import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Gauge,
  MapPin,
  Plus,
  Sun,
  Trash2,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { messages } from "@/lib/i18n";
import { addDaysToDate } from "@/lib/residency-dates";
import { todayInTimezone } from "@/lib/stay-utils";
import {
  defaultPlanDates,
  savePendingStay,
  savePendingStays,
} from "@/lib/tool-import";
import {
  countryName,
  localizeCityName,
  localizeSeason,
} from "@/lib/localize";
import { getCitySnapshots, type CitySnapshot } from "@/lib/location-guides";
import type { Language } from "@/lib/types";

interface CityCompareProps {
  language: Language;
}

export function CityCompare({ language }: CityCompareProps) {
  const router = useRouter();
  const ui = messages(language);
  const snapshots = useMemo(() => getCitySnapshots(), []);
  const [selected, setSelected] = useState<string[]>([
    "Chiang Mai",
    "Lisbon",
    "Mexico City",
  ]);

  const available = snapshots.filter(
    (city) => !selected.includes(city.city),
  );
  const chosen = snapshots.filter((city) => selected.includes(city.city));

  function addCity(cityName: string) {
    if (!cityName || selected.includes(cityName)) return;
    setSelected((current) => [...current, cityName]);
  }

  function removeCity(cityName: string) {
    setSelected((current) => current.filter((name) => name !== cityName));
  }

  function planAllCities() {
    if (chosen.length === 0) return;
    const baseStart = todayInTimezone("UTC");
    savePendingStays(
      chosen.map((city, index) => {
        const startDate = addDaysToDate(baseStart, index * 30);
        return {
          city: city.city,
          country: city.country,
          countryCode: city.countryCode,
          startDate,
          endDate: addDaysToDate(startDate, 30),
          visaType: "tourist",
          budgetCurrency: "USD",
          budgetAmount: city.monthlyBudgetUsd,
          notes: `Planned from city comparison · ${city.timezone}`,
        };
      }),
    );
    track("city_plan_all", { count: chosen.length });
    router.push("/");
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-muted-foreground">
            {ui.navCompare}
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            {ui.compareTitle}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {ui.compareHint}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value=""
            onChange={(event) => addCity(event.target.value)}
            className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={ui.compareAddCity}
          >
            <option value="">{ui.compareAddCity}</option>
            {available.map((city) => (
              <option key={city.city} value={city.city}>
                {localizeCityName(city.city, language)},{" "}
                {countryName(city.countryCode, language)}
              </option>
            ))}
          </select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => addCity(available[0]?.city ?? "")}
          >
            <Plus className="size-4" />
            {ui.compareAddCity}
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={planAllCities}
            disabled={chosen.length === 0}
          >
            <MapPin className="size-4" />
            {ui.comparePlanAll}
          </Button>
        </div>
      </div>

      {chosen.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">
          {ui.compareAddCity}
        </p>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {chosen.map((city) => (
            <CityCard
              key={city.city}
              city={city}
              language={language}
              onRemove={() => removeCity(city.city)}
            />
          ))}
        </div>
      )}

      <p className="mt-6 text-xs text-muted-foreground">
        {ui.compareSourceHint}
      </p>
    </div>
  );
}

function CityCard({
  city,
  language,
  onRemove,
}: {
  city: CitySnapshot;
  language: Language;
  onRemove: () => void;
}) {
  const router = useRouter();
  const ui = messages(language);

  function planCity() {
    const dates = defaultPlanDates(30);
    savePendingStay({
      city: city.city,
      country: city.country,
      countryCode: city.countryCode,
      ...dates,
      visaType: "tourist",
      budgetCurrency: "USD",
      budgetAmount: city.monthlyBudgetUsd,
      notes: `Planned from city comparison · ${city.timezone} · ${city.bestSeason}`,
    });
    track("city_plan_stay", { city: city.city });
    router.push("/");
  }

  return (
    <section className="flex min-h-full flex-col rounded-md border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">
            {localizeCityName(city.city, language)}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {countryName(city.countryCode, language)} · {city.countryCode}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={onRemove}
          aria-label={`${ui.compareRemove} ${city.city}`}
          className="text-destructive hover:text-destructive"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-relaxed text-muted-foreground">
        {city.summary[language]}
      </p>

      <div className="mt-4 space-y-3">
        <StatRow
          icon={<Wallet className="size-4" />}
          label={ui.contentCost}
          value={`${city.costIndex}${ui.contentOutOf100} · $${city.monthlyBudgetUsd}`}
        />
        <StatRow
          icon={<Gauge className="size-4" />}
          label={ui.contentInternet}
          value={`${city.internetScore}${ui.contentOutOf100}`}
        />
        <StatRow
          icon={<Sun className="size-4" />}
          label={ui.contentBestSeason}
          value={localizeSeason(city.bestSeason, language)}
        />
        <StatRow
          icon={<CalendarClock className="size-4" />}
          label={ui.contentTimezone}
          value={city.timezone}
        />
        <StatRow
          icon={<MapPin className="size-4" />}
          label={ui.contentVibe}
          value={`${city.vibe[language]} · ${ui.contentRecommendedStay}: ${city.recommendedStay[language]}`}
        />
      </div>

      <Button className="mt-4 w-full" onClick={planCity}>
        <MapPin className="size-4" />
        {ui.cityPlanStay}
      </Button>
    </section>
  );
}

function StatRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-muted-foreground">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium">{label}</p>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {value}
        </p>
      </div>
    </div>
  );
}
