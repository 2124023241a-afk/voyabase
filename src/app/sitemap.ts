import type { MetadataRoute } from "next";

import { getCitySnapshots } from "@/lib/location-guides";
import { citySlug } from "@/lib/location-guides";
import {
  residencyCountrySlug,
  TAX_RESIDENCY_COUNTRIES,
} from "@/lib/tool-calculators";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const staticRoutes = [
    "",
    "/pricing",
    "/tools",
    "/tools/tax-residency",
    "/tools/schengen",
    "/tools/feie",
    "/tools/runway",
    "/partners",
    "/cities",
    "/compare",
    "/calendar",
    "/data",
    "/visas",
    "/planner",
    "/share/year",
    "/traveler",
    "/privacy",
    "/terms",
    "/residency",
  ];

  const cityRoutes = getCitySnapshots().map((city) => ({
    url: `${baseUrl}/cities/${citySlug(city.city)}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const residencyRoutes = TAX_RESIDENCY_COUNTRIES.map((country) => ({
    url: `${baseUrl}/residency/${residencyCountrySlug(country.code)}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: route === "" ? 1 : 0.7,
    })),
    ...cityRoutes,
    ...residencyRoutes,
  ];
}
