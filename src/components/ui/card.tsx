import * as React from "react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  interactive?: boolean;
}

export function Card({
  elevated = false,
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[3px] border border-[#1D2833]",
        elevated ? "bg-[#17212A]" : "bg-[#111820]",
        interactive &&
          "transition-colors duration-150 hover:border-[#2F4254] hover:bg-[#141D27]",
        className
      )}
      {...props}
    />
  );
}
