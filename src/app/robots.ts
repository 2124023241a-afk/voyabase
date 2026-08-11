import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/finance",
        "/itinerary",
        "/team",
        "/availability/",
        "/print/",
        "/share/year",
        "/traveler",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
