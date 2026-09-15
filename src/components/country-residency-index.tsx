import Link from "next/link";

import { messages } from "@/lib/i18n";
import { countryName } from "@/lib/localize";
import {
  residencyCountrySlug,
  TAX_RESIDENCY_COUNTRIES,
} from "@/lib/tool-calculators";
import type { Language } from "@/lib/types";

export function CountryResidencyIndex({
  language,
}: {
  language: Language;
}) {
  const ui = messages(language);

  return (
    <section className="mt-12">
      <h2 className="text-sm font-semibold">{ui.residencyCountryPages}</h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        {ui.residencyAllCountries}{" "}
        <Link
          href="/visas"
          className="font-medium text-primary underline-offset-2 hover:underline"
        >
          {ui.visasBrowse}
        </Link>
      </p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
        {TAX_RESIDENCY_COUNTRIES.map((country) => (
          <li key={country.code}>
            <Link
              href={`/residency/${residencyCountrySlug(country.code)}`}
              className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground transition-colors hover:border-foreground/30 hover:bg-muted"
            >
              <span className="truncate">
                {countryName(country.code, language)}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {country.threshold} {ui.days}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}