import Link from "next/link";
import { ShieldOff } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080B0D] px-4">
      <div className="w-full max-w-lg rounded-[3px] border border-[#1D2833] bg-[#111820] p-8 space-y-4">
        <div className="flex items-center gap-2 font-mono text-xs text-[#FF555D]">
          <ShieldOff className="h-4 w-4" aria-hidden="true" />
          <span>HTTP 404 — RECORD NOT FOUND</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#F4F7F8]">
          This report or route does not exist.
        </h1>
        <p className="text-sm leading-relaxed text-[#A6AFBA]">
          The story may have been archived, unpublished, or the URL may be
          incorrect. Browse the live news wire or search the verified archive.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-[3px] bg-[#B6FF56] px-4 text-sm font-semibold text-[#080B0D] hover:bg-[#C8FF7D]"
          >
            Go to Homepage
          </Link>
          <Link
            href="/search"
            className="inline-flex h-10 items-center rounded-[3px] border border-[#2A3948] px-4 text-sm font-medium text-[#F4F7F8] hover:bg-[#17212A]"
          >
            Search Archive
          </Link>
        </div>
      </div>
    </div>
  );
}
