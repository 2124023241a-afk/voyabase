import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-xl font-semibold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">Last updated: August 2026</p>
      <div className="mt-6 space-y-4 text-sm leading-6">
        <p>
          Nomad OS stores your stays, transactions and settings in your
          browser and, when you sign in, in your Supabase project. We do not
          sell your data.
        </p>
        <p>
          Payment processing is handled by Stripe. We never store your card
          number. Email reminders are sent through Resend only when you
          configure the service.
        </p>
        <p>
          Visa and tax figures are informational only. Always verify with
          official sources before relying on them.
        </p>
      </div>
      <Link href="/" className="mt-8 inline-block text-sm font-medium underline">
        Back to workbench
      </Link>
    </main>
  );
}
