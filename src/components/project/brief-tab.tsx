import { Pencil, Plus, X } from "lucide-react";
import { useId, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { briefDocument, pendingQuestions } from "@/lib/brief/document";
import {
  TO_BE_CONFIRMED,
  type Brief,
  type Deliverable,
  type Fact,
  type Item,
  type Project,
  type Question,
} from "@/lib/brief/schema";
import { cn } from "@/lib/utils";

export type BriefDraft = Pick<Project, "title" | "brief" | "deliverables" | "questions">;

export const draftOf = ({ title, brief, deliverables, questions }: Project): BriefDraft => ({
  title,
  brief,
  deliverables,
  questions,
});

const written = <T extends { text: string }>(items: T[]) => items.filter((i) => i.text.trim());
const settle = (fact: Fact): Fact => ({ ...fact, value: fact.value.trim() || TO_BE_CONFIRMED });

/** Tidies a draft and keeps ticks and answers made in the other tabs since editing began. */
export function finishDraft(draft: BriefDraft, latest: Project): BriefDraft {
  const done = new Map(latest.deliverables.map((d) => [d.id, d.done]));
  const answered = new Map(latest.questions.map((q) => [q.id, q.answered]));
  const { brief } = draft;
  return {
    title: draft.title.trim(),
    brief: {
      ...brief,
      overview: brief.overview.trim() || TO_BE_CONFIRMED,
      objectives: written(brief.objectives),
      scope: written(brief.scope),
      functional: written(brief.functional),
      technical: written(brief.technical),
      assumptions: written(brief.assumptions),
      budget: settle(brief.budget),
      timeline: settle(brief.timeline),
    },
    deliverables: written(draft.deliverables).map((d) => ({
      ...d,
      done: done.get(d.id) ?? d.done,
    })),
    questions: draft.questions
      .filter((q) => q.question.trim())
      .map((q) => ({ ...q, answered: answered.get(q.id) ?? q.answered })),
  };
}

export function BriefView({ project, onEdit }: { project: Project; onEdit: () => void }) {
  return (
    <article className="rounded-xl border bg-card shadow-panel">
      <div className="flex items-center justify-between gap-4 border-b px-5 py-3.5 sm:px-8">
        <h2 className="font-bold">Project brief</h2>
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Pencil aria-hidden="true" />
          Edit brief
        </Button>
      </div>
      <div className="divide-y px-5 sm:px-8">
        {briefDocument(project).map(({ heading, paragraph, quote, bullets }) => (
          <Row key={heading} heading={heading}>
            {paragraph ? (
              <p
                className={cn(
                  "whitespace-pre-wrap",
                  paragraph === TO_BE_CONFIRMED && "font-semibold text-muted-foreground",
                )}
              >
                {paragraph}
              </p>
            ) : null}
            {quote ? <ClientQuote quote={quote} /> : null}
            {bullets ? (
              <ul className="list-disc space-y-1.5 pl-5 marker:text-primary">
                {bullets.map(({ text }, i) => (
                  <li key={i} className="whitespace-pre-wrap">
                    {text}
                  </li>
                ))}
              </ul>
            ) : null}
          </Row>
        ))}
      </div>
    </article>
  );
}

const ClientQuote = ({ quote }: { quote: string }) => (
  <p className="client-voice mt-2 text-muted-foreground">Client: “{quote}”</p>
);

function Row({
  heading,
  labelFor,
  children,
}: {
  heading: string;
  labelFor?: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-x-8 gap-y-2 py-6 md:grid-cols-[11rem_minmax(0,1fr)]">
      <h3 className="font-semibold">
        {labelFor ? <label htmlFor={labelFor}>{heading}</label> : heading}
      </h3>
      <div className="min-w-0 break-words">{children}</div>
    </section>
  );
}

const LISTS = {
  objectives: { heading: "Objectives", noun: "objective" },
  scope: { heading: "Scope", noun: "scope item" },
  functional: { heading: "Functional requirements", noun: "functional requirement" },
  technical: { heading: "Technical requirements", noun: "technical requirement" },
  assumptions: { heading: "Assumptions", noun: "assumption" },
} as const;

export function BriefEditor({
  draft,
  onChange,
  onSave,
  onCancel,
  saving,
}: {
  draft: BriefDraft;
  onChange: (draft: BriefDraft) => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
}) {
  const id = useId();
  const setBrief = (patch: Partial<Brief>) =>
    onChange({ ...draft, brief: { ...draft.brief, ...patch } });

  const listRow = (key: keyof typeof LISTS) => (
    <Row heading={LISTS[key].heading}>
      <ListEditor
        noun={LISTS[key].noun}
        items={draft.brief[key]}
        onChange={(items) => setBrief({ [key]: items })}
        create={(item) => item}
      />
    </Row>
  );
  const factRow = (key: "budget" | "timeline", heading: string) => {
    const fact = draft.brief[key];
    return (
      <Row heading={heading} labelFor={`${id}-${key}`}>
        <Input
          id={`${id}-${key}`}
          value={fact.value}
          maxLength={2000}
          placeholder={TO_BE_CONFIRMED}
          onChange={(event) => setBrief({ [key]: { ...fact, value: event.target.value } })}
        />
        {fact.quote ? <ClientQuote quote={fact.quote} /> : null}
      </Row>
    );
  };

  const pending = pendingQuestions(draft.questions).map((q) => ({ ...q, text: q.question }));

  return (
    <form
      className="rounded-xl border border-ring bg-card shadow-panel"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <div className="sticky top-13 z-20 flex items-center justify-between gap-3 rounded-t-xl border-b bg-card px-5 py-3 sm:px-8 md:top-0">
        <h2 className="font-bold">Editing brief</h2>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={saving || !draft.title.trim()}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </div>
      <div className="divide-y px-5 sm:px-8">
        <Row heading="Project title" labelFor={`${id}-title`}>
          <Input
            id={`${id}-title`}
            value={draft.title}
            maxLength={200}
            required
            onChange={(event) => onChange({ ...draft, title: event.target.value })}
          />
        </Row>
        <Row heading="Project overview" labelFor={`${id}-overview`}>
          <Textarea
            id={`${id}-overview`}
            value={draft.brief.overview}
            maxLength={10_000}
            className="field-sizing-content md:text-base"
            onChange={(event) => setBrief({ overview: event.target.value })}
          />
        </Row>
        {listRow("objectives")}
        {listRow("scope")}
        {listRow("functional")}
        {listRow("technical")}
        <Row heading="Deliverables">
          <ListEditor<Deliverable>
            noun="deliverable"
            items={draft.deliverables}
            onChange={(deliverables) => onChange({ ...draft, deliverables })}
            create={(item) => ({ ...item, quote: null, done: false })}
          />
        </Row>
        {factRow("budget", "Budget")}
        {factRow("timeline", "Timeline")}
        {listRow("assumptions")}
        <Row heading="Pending clarifications">
          <ListEditor<Question & Item>
            noun="question"
            items={pending}
            onChange={(items) =>
              onChange({
                ...draft,
                questions: [
                  ...items.map(({ text, ...question }) => ({ ...question, question: text })),
                  ...draft.questions.filter((q) => q.answered),
                ],
              })
            }
            create={(item) => ({
              ...item,
              question: item.text,
              why: "",
              priority: "medium",
              answered: false,
            })}
          />
        </Row>
      </div>
    </form>
  );
}

function ListEditor<T extends Item>({
  noun,
  items,
  onChange,
  create,
}: {
  noun: string;
  items: T[];
  onChange: (items: T[]) => void;
  create: (item: Item) => T;
}) {
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={item.id} className="flex items-start gap-1.5">
          <Textarea
            rows={1}
            value={item.text}
            maxLength={2000}
            aria-label={`${noun} ${i + 1}`}
            // Only a row just added is empty when it first appears.
            autoFocus={item.text === ""}
            onChange={(event) =>
              onChange(
                items.map((x) => (x.id === item.id ? { ...x, text: event.target.value } : x)),
              )
            }
            className="field-sizing-content min-h-10 resize-none md:text-base"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${noun} ${i + 1}`}
            onClick={() => onChange(items.filter((x) => x.id !== item.id))}
            className="shrink-0 text-muted-foreground hover:text-destructive"
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-primary"
        onClick={() => onChange([...items, create({ id: crypto.randomUUID(), text: "" })])}
      >
        <Plus aria-hidden="true" />
        Add {noun}
      </Button>
    </div>
  );
}
