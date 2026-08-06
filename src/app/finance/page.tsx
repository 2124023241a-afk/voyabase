import { FinanceView } from "@/components/finance-view";

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";
  return <FinanceView initialQuery={query} />;
}
