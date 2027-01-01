import { useEffect, useRef } from "react";

import { segmentSource } from "@/lib/brief/highlight";
import type { Requirement } from "@/lib/brief/schema";
import { cn } from "@/lib/utils";

import { STATUS } from "./status";

type Quoted = Pick<Requirement, "id" | "title" | "status" | "quote">;

/** The client's message with every quoted passage marked; selecting one selects its requirement. */
export function SourceMessage({
  text,
  requirements,
  activeId,
  onSelect,
  className,
}: {
  text: string;
  requirements: readonly Quoted[];
  activeId: string | null;
  onSelect: (id: string) => void;
  className?: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const byId = new Map(requirements.map((r) => [r.id, r]));

  useEffect(() => {
    const box = container.current;
    const mark = box?.querySelector<HTMLElement>("[data-active=true]");
    if (!box || !mark || box.scrollHeight <= box.clientHeight) return;
    // Scrolls inside the message only, never the page.
    const offset = mark.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollTo({ top: box.scrollTop + offset - box.clientHeight / 3, behavior: "smooth" });
  }, [activeId]);

  return (
    <div ref={container} className={cn("client-voice break-words whitespace-pre-wrap", className)}>
      {segmentSource(text, [...requirements]).map((segment, i) => {
        const matches = segment.requirementIds.flatMap((id) => byId.get(id) ?? []);
        const shown = matches.find((r) => r.id === activeId) ?? matches[0];
        if (!shown) return <span key={i}>{segment.text}</span>;
        const active = shown.id === activeId;
        return (
          <mark
            key={i}
            role="button"
            tabIndex={0}
            data-active={active}
            title={`${STATUS[shown.status].label}: ${shown.title}`}
            onClick={() => {
              // A passage shared by several requirements steps through them.
              const at = matches.findIndex((r) => r.id === activeId);
              onSelect((matches[at + 1] ?? matches[0] ?? shown).id);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              onSelect(shown.id);
            }}
            className={cn(
              "cursor-pointer rounded-sm box-decoration-clone px-0.5 text-foreground transition-colors hover:bg-marker-strong focus-visible:outline-2 focus-visible:outline-ring",
              STATUS[shown.status].mark,
              active && "bg-marker-strong",
            )}
          >
            {segment.text}
          </mark>
        );
      })}
    </div>
  );
}
