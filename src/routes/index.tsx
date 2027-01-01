import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { SourceMessage } from "@/components/project/source-message";
import { StatusLabel } from "@/components/project/status";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { EXAMPLE_REQUEST, EXAMPLE_REQUIREMENTS } from "@/lib/brief/sample";
import { TO_BE_CONFIRMED } from "@/lib/brief/schema";
import { cn } from "@/lib/utils";

const TITLE = "BriefReady | Turn client messages into project briefs";
const DESCRIPTION =
  "Paste a client's message and get confirmed requirements with exact quotes, open questions, and an editable project brief.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

/** Email links and provider sign-in return here with their result in the address. */
function useSignInReturn(signedIn: boolean) {
  const navigate = useNavigate();
  const [returned] = useState(() => {
    if (typeof window === "undefined") return null;
    const { hash, search } = window.location;
    const params = new URLSearchParams(hash.slice(1) || search);
    if (params.has("error")) return "failed";
    return params.has("access_token") || params.has("code") ? "signed-in" : null;
  });
  useEffect(() => {
    if (returned === "failed") {
      toast.error("That sign-in link didn't work or has expired. Log in to get a new one.");
      void navigate({ to: "/auth", replace: true });
    } else if (returned === "signed-in" && signedIn) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [returned, signedIn, navigate]);
}

function Landing() {
  const session = useSession();
  useSignInReturn(!!session);

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link to="/">
          <Brand />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Account">
          {session ? (
            <Button asChild>
              <Link to="/dashboard">Open dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link to="/auth">Log in</Link>
              </Button>
              <Button asChild>
                <Link to="/auth" search={{ mode: "signup" }}>
                  Sign up
                </Link>
              </Button>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6 sm:pt-20">
          <h1 className="max-w-4xl text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-6xl">
            Turn a messy client message into a brief you can build from.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-pretty text-muted-foreground sm:text-xl">
            BriefReady finds what your client confirmed, what's still vague and what they never
            mentioned. Every requirement comes with their exact words.
          </p>
          <Button asChild size="lg" className="mt-8">
            {session ? (
              <Link to="/new">
                Analyze a request
                <ArrowRight aria-hidden="true" />
              </Link>
            ) : (
              <Link to="/auth" search={{ mode: "signup" }}>
                Analyze your first request
                <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </Button>
          <Example />
        </section>

        <section className="bg-sidebar text-sidebar-foreground">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-3 md:gap-12 md:py-20">
            {[
              {
                title: "A brief you can edit",
                text: "Ten sections from overview to timeline, ready to adjust, then send as a PDF or paste as Markdown.",
              },
              {
                title: "Questions worth asking",
                text: "The gaps become polite questions, most urgent first, that you can copy straight into your reply.",
              },
              {
                title: "No invented answers",
                text: `If the client didn't give a budget or a date, the brief says “${TO_BE_CONFIRMED}”.`,
              },
            ].map(({ title, text }) => (
              <div key={title}>
                <h2 className="text-xl font-bold text-sidebar-accent-foreground">{title}</h2>
                <p className="mt-2 leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground sm:px-6">
        BriefReady
      </footer>
    </div>
  );
}

function Example() {
  const [activeId, setActiveId] = useState<string>("reserve");
  return (
    <div className="mt-14 overflow-hidden rounded-2xl border bg-card shadow-panel md:grid md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
      <div className="p-5 sm:p-8">
        <h2 className="text-sm font-semibold text-muted-foreground">
          Example message from a client
        </h2>
        <SourceMessage
          text={EXAMPLE_REQUEST}
          requirements={EXAMPLE_REQUIREMENTS}
          activeId={activeId}
          onSelect={setActiveId}
          className="mt-3 text-lg sm:text-xl"
        />
      </div>
      <div className="border-t bg-background/60 p-5 sm:p-8 md:border-t-0 md:border-l">
        <h2 className="text-sm font-semibold text-muted-foreground">What BriefReady finds</h2>
        <ul className="mt-3 space-y-2">
          {EXAMPLE_REQUIREMENTS.map(({ id, title, status, quote }) => (
            <li key={id}>
              <button
                type="button"
                aria-pressed={id === activeId}
                onClick={() => setActiveId(id)}
                className={cn(
                  "w-full cursor-pointer rounded-lg border bg-card px-4 py-3 text-left transition-colors hover:border-marker-strong focus-visible:outline-2 focus-visible:outline-ring",
                  id === activeId && "border-primary",
                )}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="font-semibold">{title}</span>
                  <StatusLabel status={status} />
                </span>
                {quote ? null : (
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {TO_BE_CONFIRMED}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
