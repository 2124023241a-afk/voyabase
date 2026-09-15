export type Language = "zh" | "en" | "ja";
export type Region = "global" | "us" | "eu" | "jp";

export type VisaType =
  | "visa-free"
  | "tourist"
  | "digital-nomad"
  | "work"
  | "e-visa"
  | "other";

export type CurrencyCode =
  | "USD"
  | "EUR"
  | "CNY"
  | "THB"
  | "JPY"
  | "GBP"
  | "AUD"
  | "CAD"
  | "SGD"
  | "KRW";

export interface Stay {
  id: string;
  city: string;
  country: string;
  countryCode: string;
  startDate: string;
  endDate: string;
  visaType: VisaType;
  visaDaysLeft: number;
  budgetCurrency: CurrencyCode;
  budgetAmount: number;
  notes: string;
  updatedAt?: string;
  sample?: boolean;
}

export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  stayId: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  category: string;
  date: string;
  note: string;
  description?: string;
  source?: "manual" | "csv";
  importKey?: string;
  updatedAt?: string;
  sample?: boolean;
}

export interface Settings {
  defaultCurrency: CurrencyCode;
  displayTimezone: string;
  language: Language;
  region: Region;
  nationality?: Nationality;
  reminderEmail?: string;
  updatedAt?: string;
}

export type Nationality = "US" | "EU" | "GB" | "other";

export type TeamMemberRole = "owner" | "member";
export type TeamMemberStatus = "active" | "invited";
export type SharedField =
  | "timezone"
  | "region"
  | "stays"
  | "visa"
  | "tax"
  | "availability";

export interface ShareConsent {
  sharedFields: SharedField[];
  updatedAt: string;
}

export interface Organization {
  id: string;
  name: string;
  ownerEmail: string;
  billingPlan: "demo" | "employer";
  monthlyPricePerSeat: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface TeamMember {
  id: string;
  organizationId: string;
  userId?: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  status: TeamMemberStatus;
  timezone: string;
  region: Region;
  workingDays: number[];
  workingHoursStart: string;
  workingHoursEnd: string;
  stays: Stay[];
  consent?: ShareConsent;
  shareToken?: string;
  updatedAt?: string;
  sample?: boolean;
}

export type StayStatus = "active" | "upcoming" | "ended";
export type AlertKind = "stay-ending" | "visa-expiring" | "budget-over";
export type AlertSeverity = "critical" | "warning";

export interface DerivedAlert {
  id: string;
  stayId: string;
  kind: AlertKind;
  severity: AlertSeverity;
  days: number;
}
