"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "cyan";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-[#B6FF56] text-[#080B0D] font-semibold hover:bg-[#C8FF7D] active:translate-y-px border border-[#B6FF56]",
  secondary:
    "bg-[#17212A] text-[#F4F7F8] hover:bg-[#1E2C38] border border-[#2A3948]",
  outline:
    "bg-transparent text-[#F4F7F8] hover:bg-[#111820] border border-[#2A3948] hover:border-[#3E5368]",
  ghost: "bg-transparent text-[#A6AFBA] hover:text-[#F4F7F8] hover:bg-[#111820] border border-transparent",
  danger:
    "bg-[#FF555D]/15 text-[#FF555D] hover:bg-[#FF555D]/25 border border-[#FF555D]/40",
  cyan: "bg-[#36D9E8]/15 text-[#36D9E8] hover:bg-[#36D9E8]/25 border border-[#36D9E8]/40",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center rounded-[3px] font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
