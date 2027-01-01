import { useState } from "react";

import { TO_BE_CONFIRMED, type Project, type Requirement } from "@/lib/brief/schema";
import { cn } from "@/lib/utils";

import { SourceMessage } from "./source-message";
import { STATUS, StatusLabel } from "./status";

const ORDER = ["confirmed", "unclear", "missing"] as const;

export function RequirementsTab({ project }: { project: Project }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const selectFromMessage = (id: string) => {
    setActiveId(id);
    document.getElementById(`requirement-${id}`)?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section
        aria-labelledby="client-message-title"
        className="rounded-xl border bg-card shadow-panel lg:sticky lg:top-6"
      >
        <div className="border-b px-5 py-3.5">
          <h2 id="client-message-title" className="font-bold">
            Client's message
          </h2>
          <p className="text-sm text-muted-foreground">
            Select a marked passage to see its requirement.
          </p>
        </div>
        <SourceMessage
          text={project.client_request}
          requirements={project.requirements}
          activeId={activeId}
          onSelect={selectFromMessage}
          className="max-h-[50vh] overflow-y-auto px-5 py-4 lg:max-h-[calc(100vh-10rem)]"
        />
      </section>

      <div className="space-y-8">
        {project.discarded_count > 0 ? (
          <p className="rounded-lg border bg-secondary px-4 py-3 text-sm">
            {project.discarded_count === 1
              ? "1 suggested point was left out because it wasn't backed by the client's own words."
              : `${project.discarded_count} suggested points were left out because they weren't backed by the client's own words.`}
          </p>
        ) : null}
        {ORDER.map((status) => {
          const items = project.requirements.filter((r) => r.status === status);
          return (
            <section key={status} aria-label={`${STATUS[status].label} requirements`}>
              <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
                <h2 className="flex items-baseline gap-2">
                  <StatusLabel status={status} className="text-lg [&_svg]:size-5" />
                  <span className="text-muted-foreground tabular-nums">{items.length}</span>
                </h2>
                <p className="text-sm text-muted-foreground">{STATUS[status].note}</p>
              </div>
              {items.length > 0 ? (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <RequirementCard
                      key={item.id}
                      requirement={item}
                      active={item.id === activeId}
                      onSelect={() => setActiveId(item.id)}
                    />
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-dashed border-input px-5 py-4 text-muted-foreground">
                  None found in this message.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function RequirementCard({
  requirement,
  active,
  onSelect,
}: {
  requirement: Requirement;
  active: boolean;
  onSelect: () => void;
}) {
  const { id, title, detail, quote, reason, status, category } = requirement;
  const body = (
    <>
      <span className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{title}</span>
        <span className="shrink-0 text-xs text-muted-foreground capitalize">{category}</span>
      </span>
      <span className="mt-1 block text-muted-foreground">{detail}</span>
      {quote ? (
        <span className="client-voice mt-3 block">
          <span className={cn("rounded-sm box-decoration-clone px-0.5", STATUS[status].mark)}>
            “{quote}”
          </span>
        </span>
      ) : (
        <span className="mt-3 block font-semibold text-muted-foreground">{TO_BE_CONFIRMED}</span>
      )}
      {status !== "confirmed" && reason ? (
        <span className="mt-2 block text-sm text-muted-foreground">{reason}</span>
      ) : null}
    </>
  );
  const box = "block w-full rounded-xl border bg-card p-4 text-left shadow-panel break-words";

  return (
    <li id={`requirement-${id}`} className="scroll-my-24">
      {quote ? (
        <button
          type="button"
          aria-pressed={active}
          onClick={onSelect}
          className={cn(
            box,
            "cursor-pointer transition-colors hover:border-marker-strong focus-visible:outline-2 focus-visible:outline-ring",
            active && "border-primary ring-1 ring-primary",
          )}
        >
          {body}
        </button>
      ) : (
        <div className={cn(box, "border-dashed border-input shadow-none")}>{body}</div>
      )}
    </li>
  );
}
