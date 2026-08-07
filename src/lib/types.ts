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
  reminderEmail?: string;
  updatedAt?: string;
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
