import { CopyButton } from "@/components/copy-button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { checklistText, completionPercentage } from "@/lib/brief/document";
import type { Deliverable } from "@/lib/brief/schema";
import { cn } from "@/lib/utils";

export function ChecklistTab({
  deliverables,
  onToggle,
}: {
  deliverables: Deliverable[];
  onToggle: (id: string, done: boolean) => void;
}) {
  const percentage = completionPercentage(deliverables);
  const finished = deliverables.filter((d) => d.done).length;

  if (deliverables.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-input bg-card px-6 py-12 text-center text-muted-foreground">
        The client didn't name anything to hand over. Edit the brief to add deliverables.
      </p>
    );
  }

  return (
    <section className="rounded-xl border bg-card shadow-panel">
      <div className="border-b px-5 py-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-bold">Deliverables checklist</h2>
            <p className="mt-1 text-muted-foreground">
              <span className="text-4xl font-bold text-foreground tabular-nums">{percentage}%</span>{" "}
              complete, {finished} of {deliverables.length} done
            </p>
          </div>
          <CopyButton text={() => checklistText(deliverables)} label="Copy checklist" />
        </div>
        <Progress value={percentage} aria-label="Checklist completion" className="mt-4" />
      </div>
      <ul className="divide-y">
        {deliverables.map(({ id, text, quote, done }) => (
          <li key={id}>
            <label className="flex cursor-pointer items-start gap-4 px-5 py-4 transition-colors hover:bg-accent/50 sm:px-8">
              <Checkbox
                checked={done}
                onCheckedChange={(checked) => onToggle(id, checked === true)}
                aria-label={text}
                className="mt-0.5 size-5 rounded-md"
              />
              <span className="min-w-0 break-words">
                <span
                  className={cn(
                    "block font-medium",
                    done && "text-muted-foreground line-through decoration-marker-strong",
                  )}
                >
                  {text}
                </span>
                {quote ? (
                  <span className="client-voice mt-0.5 block text-muted-foreground">“{quote}”</span>
                ) : null}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
