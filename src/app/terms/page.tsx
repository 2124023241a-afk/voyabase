import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-xl font-semibold">Terms of Service</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: August 2026</p>
      <div className="mt-6 space-y-4 text-sm leading-6">
        <p>
          Nomad OS is a planning tool. It is not a licensed tax advisor,
          immigration lawyer, or accounting firm.
        </p>
        <p>
          You are responsible for verifying visa eligibility, tax filing
          requirements and deadlines with official authorities in each country.
        </p>
        <p>
          Pro subscriptions are billed by Stripe. You can cancel anytime;
          access continues until the end of the billing period.
        </p>
      </div>
      <Link href="/" className="mt-8 inline-block text-sm font-medium underline">
        Back to workbench
      </Link>
    </main>
  );
}
