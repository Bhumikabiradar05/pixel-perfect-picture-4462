import { createFileRoute } from "@tanstack/react-router";
import { Check, CircleAlert, LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useAnalysis } from "@/components/analysis-provider";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { AnalysisProgress } from "@/lib/analysis-client";
import { SAMPLE_REQUEST } from "@/lib/brief/sample";
import { MAX_REQUEST_LENGTH, MIN_REQUEST_LENGTH } from "@/lib/brief/schema";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_workspace/new")({
  head: () => ({
    meta: [
      { title: "New analysis | BriefReady" },
      { name: "description", content: "Paste a client request and turn it into a project brief." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewAnalysis,
});

function NewAnalysis() {
  const { text, setText, progress, error, start } = useAnalysis();
  const [invalid, setInvalid] = useState<string | null>(null);
  const length = text.trim().length;

  const change = (value: string) => {
    setText(value);
    setInvalid(null);
  };

  const submit = () => {
    if (length === 0) return setInvalid("Paste your client's message first.");
    if (length < MIN_REQUEST_LENGTH) {
      return setInvalid(
        `That's too short to analyze. Add at least ${MIN_REQUEST_LENGTH - length} more characters.`,
      );
    }
    if (length > MAX_REQUEST_LENGTH) {
      return setInvalid(
        `That's ${(length - MAX_REQUEST_LENGTH).toLocaleString()} characters too long. Shorten it and try again.`,
      );
    }
    setInvalid(null);
    return void start();
  };

  const useSample = () => {
    const previous = text;
    change(SAMPLE_REQUEST);
    if (previous.trim() && previous !== SAMPLE_REQUEST) {
      toast("Your text was replaced with the sample.", {
        action: { label: "Undo", onClick: () => change(previous) },
      });
    }
  };

  const message = invalid ?? error;

  return (
    <div className="mx-auto max-w-3xl animate-rise">
      <h1 className="text-3xl font-bold tracking-tight">New analysis</h1>
      <p className="mt-2 text-muted-foreground">
        Paste the email, chat or call notes exactly as your client wrote them.
      </p>

      <form
        className="mt-6 overflow-hidden rounded-xl border bg-card shadow-panel focus-within:border-ring"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="flex items-center justify-between gap-3 border-b py-2 pr-2 pl-5">
          <label htmlFor="client-request" className="font-semibold">
            Client request
          </label>
          <Button type="button" variant="ghost" size="sm" onClick={useSample} disabled={!!progress}>
            Use sample request
          </Button>
        </div>
        <Textarea
          id="client-request"
          value={text}
          onChange={(event) => change(event.target.value)}
          readOnly={!!progress}
          aria-invalid={!!invalid}
          aria-describedby="client-request-count client-request-message"
          placeholder="Hi, we need a website for our shop. Customers should be able to…"
          className={cn(
            "client-voice resize-y rounded-none border-0 px-5 py-4 text-lg shadow-none focus-visible:ring-0 md:text-lg",
            // Makes room for the progress below while an analysis runs.
            progress ? "h-44 text-muted-foreground" : "min-h-[45vh]",
          )}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
          <p
            id="client-request-count"
            className={cn(
              "text-sm text-muted-foreground",
              length > MAX_REQUEST_LENGTH && "font-semibold text-destructive",
            )}
          >
            {length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()} characters
          </p>
          <Button type="submit" disabled={!!progress}>
            {progress ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles aria-hidden="true" />
            )}
            {progress ? "Analyzing…" : "Analyze request"}
          </Button>
        </div>
      </form>

      <div id="client-request-message" role="alert">
        {message && !progress ? (
          <p className="mt-4 flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-destructive">
            <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            {message}
          </p>
        ) : null}
      </div>
      {progress ? <Progress progress={progress} /> : null}
    </div>
  );
}

/** Reports what has actually arrived from the analysis so far. */
function Progress({ progress }: { progress: AnalysisProgress }) {
  const { requirements, questions, writingBrief } = progress;
  const steps = [
    { label: "Reading the message", done: requirements > 0 || writingBrief, detail: "" },
    {
      label: "Sorting requirements",
      done: writingBrief,
      detail: requirements > 0 ? `${requirements} found` : "",
    },
    { label: "Writing the brief", done: questions > 0, detail: "" },
    {
      label: "Preparing questions for the client",
      done: false,
      detail: questions > 0 ? `${questions} so far` : "",
    },
  ];
  const current = steps.findIndex((step) => !step.done);

  return (
    <div role="status" className="mt-4 animate-rise rounded-xl border bg-card p-5 shadow-panel">
      <ol className="space-y-3">
        {steps.map(({ label, done, detail }, i) => (
          <li
            key={label}
            className={cn(
              "flex items-center gap-3",
              i > current ? "text-muted-foreground" : "font-medium",
            )}
          >
            {done ? (
              <Check className="size-5 text-primary" aria-hidden="true" />
            ) : i === current ? (
              <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" />
            ) : (
              <span className="grid size-5 place-items-center" aria-hidden="true">
                <span className="size-1.5 rounded-full bg-input" />
              </span>
            )}
            {label}
            {detail ? (
              <span className="ml-auto text-sm font-normal text-muted-foreground tabular-nums">
                {detail}
              </span>
            ) : null}
          </li>
        ))}
      </ol>
      <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
        You can open other pages meanwhile. The brief is saved when it's done.
      </p>
    </div>
  );
}
