import { CircleCheck, CircleDashed, CircleHelp } from "lucide-react";

import type { RequirementStatus } from "@/lib/brief/schema";
import { cn } from "@/lib/utils";

export const STATUS = {
  confirmed: {
    label: "Confirmed",
    icon: CircleCheck,
    text: "text-primary",
    mark: "bg-marker",
    note: "Clearly asked for by the client.",
  },
  unclear: {
    label: "Unclear",
    icon: CircleHelp,
    text: "text-accent-foreground",
    mark: "bg-accent underline decoration-marker-strong decoration-dashed decoration-2 underline-offset-4",
    note: "Mentioned, but too vague to build from.",
  },
  missing: {
    label: "Missing",
    icon: CircleDashed,
    text: "text-muted-foreground",
    mark: "",
    note: "Never mentioned, and worth asking about.",
  },
} as const;

export function StatusLabel({
  status,
  className,
}: {
  status: RequirementStatus;
  className?: string;
}) {
  const { icon: Icon, label, text } = STATUS[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-semibold", text, className)}>
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}
