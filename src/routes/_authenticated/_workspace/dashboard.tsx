import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Plus } from "lucide-react";

import { ProjectList } from "@/components/project/project-list";
import { PageError, PageLoading, PageMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { dashboardQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/_workspace/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard | BriefReady" },
      { name: "description", content: "Your recent project briefs and open questions." },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery()),
  pendingComponent: () => <PageLoading label="Loading your dashboard" />,
  errorComponent: PageError,
  notFoundComponent: () => <PageMessage title="Not found">This page doesn't exist.</PageMessage>,
  component: Dashboard,
});

function Dashboard() {
  const { data } = useSuspenseQuery(dashboardQuery());
  const stats = [
    { label: "Total briefs", value: data.totalBriefs },
    { label: "Confirmed requirements", value: data.confirmedRequirements },
    { label: "Pending questions", value: data.pendingQuestions },
  ];

  return (
    <div className="animate-rise">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <Button asChild>
          <Link to="/new">
            <Plus aria-hidden="true" />
            New analysis
          </Link>
        </Button>
      </div>

      <dl className="mt-8 grid rounded-xl border bg-card shadow-panel max-sm:divide-y sm:grid-cols-3 sm:divide-x">
        {stats.map(({ label, value }) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4 px-5 py-4 sm:flex-col sm:justify-start sm:gap-1 sm:px-6 sm:py-6"
          >
            <dt className="text-sm text-muted-foreground sm:order-2">{label}</dt>
            <dd className="text-3xl font-bold tracking-tight tabular-nums sm:text-5xl">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold">Recent analyses</h2>
          {data.totalBriefs > data.recent.length ? (
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              All projects
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        {data.recent.length > 0 ? (
          <ProjectList projects={data.recent} />
        ) : (
          <div className="rounded-xl border border-dashed border-input bg-card px-6 py-12 text-center">
            <p className="font-semibold">No briefs yet</p>
            <p className="mx-auto mt-1 max-w-sm text-muted-foreground">
              Paste a client's message and BriefReady sorts out what's confirmed, what's vague and
              what to ask.
            </p>
            <Button asChild className="mt-5">
              <Link to="/new">Analyze your first request</Link>
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
