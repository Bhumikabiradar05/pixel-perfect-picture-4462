import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { ProjectList } from "@/components/project/project-list";
import { PageError, PageLoading, PageMessage } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { projectListQuery } from "@/lib/queries";

const pageNumber = (page: number) => Math.min(Math.max(Math.trunc(page), 1), 10_000);

export const Route = createFileRoute("/_authenticated/_workspace/projects/")({
  validateSearch: z.object({
    q: z.string().default("").catch(""),
    page: z.number().default(1).catch(1),
  }),
  head: () => ({
    meta: [
      { title: "Projects | BriefReady" },
      { name: "description", content: "All your saved project briefs." },
      { name: "robots", content: "noindex" },
    ],
  }),
  loaderDeps: ({ search }) => ({ q: search.q.slice(0, 200), page: pageNumber(search.page) }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(projectListQuery(deps.q, deps.page)),
  pendingComponent: () => <PageLoading label="Loading your projects" />,
  errorComponent: PageError,
  notFoundComponent: () => <PageMessage title="Not found">This page doesn't exist.</PageMessage>,
  component: Projects,
});

function Projects() {
  const { q, page } = Route.useLoaderDeps();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(projectListQuery(q, page));
  const [term, setTerm] = useState(q);

  useEffect(() => {
    if (term.trim() === q) return;
    const timer = setTimeout(() => {
      void navigate({ to: ".", search: { q: term.trim(), page: 1 }, replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [term, q, navigate]);

  // Deleting the last project on a page leaves that page empty.
  useEffect(() => {
    if (data.projects.length === 0 && page > 1) {
      void navigate({ to: ".", search: { q, page: Math.max(data.pageCount, 1) }, replace: true });
    }
  }, [data, page, q, navigate]);

  return (
    <div className="animate-rise">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
        <Button asChild>
          <Link to="/new">
            <Plus aria-hidden="true" />
            New analysis
          </Link>
        </Button>
      </div>

      <div className="relative mt-6 max-w-md">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search projects by title"
          placeholder="Search by title"
          maxLength={200}
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          className="pl-9"
        />
      </div>

      <div className="mt-5">
        {data.projects.length > 0 ? (
          <ProjectList projects={data.projects} />
        ) : (
          <div className="rounded-xl border border-dashed border-input bg-card px-6 py-12 text-center">
            <p className="font-semibold">{q ? `No project matches “${q}”` : "No projects yet"}</p>
            <p className="mt-1 text-muted-foreground">
              {q ? "Try another word from the title." : "Every request you analyze is saved here."}
            </p>
          </div>
        )}
      </div>

      {data.pageCount > 1 ? (
        <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-4">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => void navigate({ to: ".", search: { q, page: page - 1 } })}
          >
            <ChevronLeft aria-hidden="true" />
            Previous
          </Button>
          <p className="text-sm text-muted-foreground tabular-nums">
            Page {page} of {data.pageCount}
          </p>
          <Button
            variant="outline"
            disabled={page >= data.pageCount}
            onClick={() => void navigate({ to: ".", search: { q, page: page + 1 } })}
          >
            Next
            <ChevronRight aria-hidden="true" />
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
