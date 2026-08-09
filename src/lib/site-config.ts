export interface SiteConfig {
  appUrl: string;
  supportEmail: string;
  legalEntity: string;
}

export function siteConfig(): SiteConfig {
  return {
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    supportEmail:
      process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@[your-domain]",
    legalEntity:
      process.env.NEXT_PUBLIC_LEGAL_ENTITY || "[Founder or company name]",
  };
}
