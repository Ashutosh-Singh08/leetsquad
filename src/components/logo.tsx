import Link from "next/link";
import { cn } from "@/lib/utils";

/** `compact` hides the name on phones, where the header needs the room. */
export function Logo({ href = "/", compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="flex w-fit shrink-0 items-center gap-2 rounded-sm font-semibold tracking-tight">
      <svg viewBox="0 0 20 20" className="size-5 text-primary" fill="currentColor" aria-hidden="true">
        <rect x="1" y="10" width="5" height="8" rx="1" opacity=".55" />
        <rect x="7.5" y="3" width="5" height="15" rx="1" />
        <rect x="14" y="13" width="5" height="5" rx="1" opacity=".35" />
      </svg>
      <span className={cn(compact && "max-sm:sr-only")}>LeetSquad</span>
    </Link>
  );
}
