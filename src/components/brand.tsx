import { cn } from "@/lib/utils";

/** The same mark as public/favicon.svg: a client quotation above two lines of brief. */
export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-bold tracking-tight", className)}>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0">
        <rect width="32" height="32" rx="9" className="fill-primary" />
        <path
          className="fill-primary-foreground"
          d="M8 14.5V11a4 4 0 0 1 4-4v2.4A1.8 1.8 0 0 0 10.3 11h1.7v3.5zM14.5 14.5V11a4 4 0 0 1 4-4v2.4a1.8 1.8 0 0 0-1.7 1.6h1.7v3.5z"
        />
        <path
          className="stroke-primary-foreground"
          strokeWidth="2.6"
          strokeLinecap="round"
          d="M9.3 19.5h13.4M9.3 24.3h8.2"
        />
      </svg>
      <span className="text-lg">BriefReady</span>
    </span>
  );
}
