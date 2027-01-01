import { Check, RotateCcw } from "lucide-react";

import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { pendingQuestions, questionsText } from "@/lib/brief/document";
import type { Question } from "@/lib/brief/schema";
import { cn } from "@/lib/utils";

const PRIORITY = {
  high: { label: "High priority", style: "bg-primary text-primary-foreground" },
  medium: { label: "Medium priority", style: "bg-marker text-accent-foreground" },
  low: { label: "Low priority", style: "bg-secondary text-muted-foreground" },
} as const;

const RANK = { high: 0, medium: 1, low: 2 } as const;
const byPriority = (a: Question, b: Question) => RANK[a.priority] - RANK[b.priority];

export function QuestionsTab({
  questions,
  onAnswered,
}: {
  questions: Question[];
  onAnswered: (id: string, answered: boolean) => void;
}) {
  const pending = pendingQuestions(questions).sort(byPriority);
  const answered = questions.filter((q) => q.answered).sort(byPriority);

  if (questions.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-input bg-card px-6 py-12 text-center text-muted-foreground">
        Nothing to ask the client. Edit the brief to add a question of your own.
      </p>
    );
  }

  return (
    <section className="rounded-xl border bg-card shadow-panel">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4 sm:px-8">
        <div>
          <h2 className="font-bold">Questions for the client</h2>
          <p className="text-sm text-muted-foreground">
            {pending.length} pending, {answered.length} answered
          </p>
        </div>
        <CopyButton
          text={() => questionsText(pending)}
          label="Copy all pending"
          disabled={pending.length === 0}
        />
      </div>
      <ul className="divide-y">
        {[...pending, ...answered].map((question) => (
          <li
            key={question.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 px-5 py-5 sm:px-8"
          >
            <div className="min-w-0 break-words">
              <span
                className={cn(
                  "inline-block rounded-md px-2 py-0.5 text-xs font-semibold",
                  question.answered
                    ? "bg-secondary text-muted-foreground"
                    : PRIORITY[question.priority].style,
                )}
              >
                {question.answered ? "Answered" : PRIORITY[question.priority].label}
              </span>
              <p
                className={cn(
                  "mt-2 text-lg leading-snug font-medium",
                  question.answered && "text-muted-foreground",
                )}
              >
                {question.question}
              </p>
              {question.why ? <p className="mt-1 text-muted-foreground">{question.why}</p> : null}
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 -ml-3 text-primary"
                onClick={() => onAnswered(question.id, !question.answered)}
              >
                {question.answered ? (
                  <RotateCcw aria-hidden="true" />
                ) : (
                  <Check aria-hidden="true" />
                )}
                {question.answered ? "Mark as pending" : "Mark as answered"}
              </Button>
            </div>
            <CopyButton text={() => question.question} label="Copy question" iconOnly />
          </li>
        ))}
      </ul>
    </section>
  );
}
