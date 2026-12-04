"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[PUBLIC_ROUTE_ERROR]", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <div className="rounded-[3px] border border-[#FF555D]/40 bg-[#111820] p-8 space-y-4">
        <div className="flex items-center gap-3 text-[#FF555D]">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          <span className="font-mono text-xs uppercase tracking-wider">
            Feed Interruption
          </span>
        </div>
        <h1 className="font-display text-2xl font-bold text-[#F4F7F8]">
          Unable to load this briefing view
        </h1>
        <p className="text-sm leading-relaxed text-[#A6AFBA]">
          An unexpected server issue prevented this section from loading. Retry the
          request or return to the main intelligence wire.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Button onClick={reset}>Retry Request</Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-[3px] border border-[#2A3948] px-4 text-sm font-medium text-[#F4F7F8] hover:bg-[#17212A]"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
