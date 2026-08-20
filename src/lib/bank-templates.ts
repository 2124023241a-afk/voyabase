export interface BankTemplate {
  id: string;
  name: string;
  description: string;
  dateFormat: "us" | "eu";
  columns: {
    date: string[];
    description: string[];
    amount: string[];
    type?: string[];
    category?: string[];
    note?: string[];
  };
}

export const BANK_TEMPLATES: BankTemplate[] = [
  {
    id: "auto",
    name: "Auto-detect",
    description: "Let Voyabase guess the columns automatically.",
    dateFormat: "eu",
    columns: {
      date: [],
      description: [],
      amount: [],
    },
  },
  {
    id: "chase-credit",
    name: "Chase (credit card)",
    description: "Export as .CSV from your Chase card activity.",
    dateFormat: "us",
    columns: {
      date: ["Transaction Date", "Post Date"],
      description: ["Description", "Merchant"],
      amount: ["Amount"],
      type: ["Type"],
      category: ["Category"],
    },
  },
  {
    id: "chase-checking",
    name: "Chase (checking)",
    description: "Export as .CSV from your Chase account activity.",
    dateFormat: "us",
    columns: {
      date: ["Posting Date", "Date"],
      description: ["Description", "Details"],
      amount: ["Amount"],
      type: ["Type"],
    },
  },
  {
    id: "wells-fargo-credit",
    name: "Wells Fargo (credit card)",
    description: "Export as .CSV from your card account.",
    dateFormat: "us",
    columns: {
      date: ["Posted Date", "Date"],
      description: ["Payee", "Merchant", "Description"],
      amount: ["Amount"],
      category: ["Category"],
    },
  },
  {
    id: "wells-fargo-checking",
    name: "Wells Fargo (checking)",
    description: "Export as .CSV from your checking account.",
    dateFormat: "us",
    columns: {
      date: ["Date"],
      description: ["Description", "Details"],
      amount: ["Amount"],
      type: ["Type"],
    },
  },
  {
    id: "n26",
    name: "N26",
    description: "Export the transaction statement .CSV from N26.",
    dateFormat: "eu",
    columns: {
      date: ["Booking Date", "Value Date"],
      description: ["Payment Reference", "Partner Name"],
      amount: ["Amount (EUR)", "Amount"],
      category: ["Category"],
    },
  },
  {
    id: "revolut",
    name: "Revolut",
    description: "Export your statement as .CSV from Revolut.",
    dateFormat: "eu",
    columns: {
      date: ["Started Date", "Completed Date"],
      description: ["Description", "Payee"],
      amount: ["Amount"],
      type: ["Type"],
      category: ["Category"],
    },
  },
];

export function bankTemplate(id: string): BankTemplate | undefined {
  return BANK_TEMPLATES.find((template) => template.id === id);
}

export function resolveColumnsForTemplate(
  headers: string[],
  template: BankTemplate,
): Record<string, number> {
  const columns: Record<string, number> = {};
  const normalized = headers.map((header) =>
    header.trim().toLowerCase().replace(/\s+/g, " "),
  );

  function assign(field: keyof BankTemplate["columns"]) {
    if (columns[field] != null) return;
    const aliases = (template.columns[field] ?? []).map((alias) =>
      alias.trim().toLowerCase().replace(/\s+/g, " "),
    );
    const index = normalized.findIndex((header) => aliases.includes(header));
    if (index >= 0) columns[field] = index;
  }

  assign("date");
  assign("description");
  assign("amount");
  assign("type");
  assign("category");
  assign("note");
  return columns;
}