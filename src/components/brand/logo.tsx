import Link from "next/link";
import { Sparkles } from "lucide-react";
import { BRAND_CONFIG } from "@/lib/config/brand";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 font-semibold tracking-tight text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] rounded-md",
        className
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white shadow-xs">
        <Sparkles className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="text-lg font-bold tracking-tight">
        {BRAND_CONFIG.name}
      </span>
    </Link>
  );
}
