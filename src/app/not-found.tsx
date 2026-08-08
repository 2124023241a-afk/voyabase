import Link from "next/link";
import { Compass } from "lucide-react";

import {
  NotFoundBackLabel,
  NotFoundContent,
} from "@/components/not-found-content";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 text-center">
      <div className="flex size-12 items-center justify-center rounded-lg bg-foreground text-background shadow-card">
        <Compass className="size-5" />
      </div>
      <NotFoundContent />
      <Link
        href="/"
        className="mt-6 inline-flex h-9 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background transition-transform hover:bg-foreground/90 active:scale-[0.98]"
      >
        <Compass className="size-4" />
        <NotFoundBackLabel />
      </Link>
    </main>
  );
}
