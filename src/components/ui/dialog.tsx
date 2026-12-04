"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: DialogProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B0D]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reddex-dialog-title"
      onClick={onClose}
    >
      <div
        className={cn(
          "w-full max-w-lg rounded-[3px] border border-[#2A3948] bg-[#111820] p-6 shadow-2xl",
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1D2833] pb-4">
          <div>
            <h2
              id="reddex-dialog-title"
              className="font-display text-lg font-semibold text-[#F4F7F8]"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-xs text-[#A6AFBA]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-[2px] p-1 text-[#A6AFBA] hover:bg-[#17212A] hover:text-[#F4F7F8] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
}
