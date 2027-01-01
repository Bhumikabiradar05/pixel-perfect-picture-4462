import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useBlocker } from "@tanstack/react-router";
import { ChevronLeft, Download, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { CopyButton } from "@/components/copy-button";
import {
  BriefEditor,
  BriefView,
  draftOf,
  finishDraft,
  type BriefDraft,
} from "@/components/project/brief-tab";
import { ChecklistTab } from "@/components/project/checklist-tab";
import { DeleteProject } from "@/components/project/delete-project";
import { QuestionsTab } from "@/components/project/questions-tab";
import { RequirementsTab } from "@/components/project/requirements-tab";
import { PageError, PageLoading, PageMessage } from "@/components/states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProjectUpdates } from "@/hooks/use-project-updates";
import { briefMarkdown, exportFilename, pendingQuestions } from "@/lib/brief/document";
import type { Project } from "@/lib/brief/schema";
import { deliverFile } from "@/lib/browser";
import { projectQuery } from "@/lib/queries";

// Drops the icons on phones so the actions stay on one line.
const EXPORT_BUTTON = "max-sm:px-3 max-sm:[&_svg]:hidden";

const TABS = ["requirements", "brief", "checklist", "questions"] as const;

export const Route = createFileRoute("/_authenticated/_workspace/projects/$projectId")({
  validateSearch: z.object({ tab: z.string().optional().catch(undefined) }),
  loader: async ({ context, params }) => {
    const project = await context.queryClient.ensureQueryData(projectQuery(params.projectId));
    if (!project) throw notFound();
    return { title: project.title };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title ?? "Project"} | BriefReady` },
      { name: "description", content: "Requirements, brief, checklist and client questions." },
      { name: "robots", content: "noindex" },
    ],
  }),
  pendingComponent: () => <PageLoading label="Opening the project" />,
  errorComponent: PageError,
  notFoundComponent: () => (
    <PageMessage
      title="Project not found"
      action={
        <Button asChild>
          <Link to="/projects">See your projects</Link>
        </Button>
      }
    >
      It may have been deleted, or it belongs to another account.
    </PageMessage>
  ),
  component: ProjectPage,
});

function ProjectPage() {
  const { projectId } = Route.useParams();
  const { data: project } = useSuspenseQuery(projectQuery(projectId));
  // The key gives each project its own editing state.
  return project ? <ProjectWorkspace key={project.id} project={project} /> : null;
}

function ProjectWorkspace({ project }: { project: Project }) {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  const tab = TABS.find((t) => t === search.tab) ?? "requirements";
  const updates = useProjectUpdates(project.id);
  const [draft, setDraft] = useState<BriefDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [discarding, setDiscarding] = useState(false);

  const dirty =
    draft !== null &&
    JSON.stringify(finishDraft(draft, project)) !==
      JSON.stringify(finishDraft(draftOf(project), project));

  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) => dirty && current.pathname !== next.pathname,
    enableBeforeUnload: () => dirty,
    withResolver: true,
  });

  const saveDraft = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      await updates.save(finishDraft(draft, project));
      setDraft(null);
      toast.success("Brief saved.");
    } catch {
      // The failure is already reported, and the draft stays open to retry.
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { value: "requirements", label: "Requirements", count: project.requirements.length },
    { value: "brief", label: "Brief", count: null },
    { value: "checklist", label: "Checklist", count: project.deliverables.length },
    { value: "questions", label: "Questions", count: pendingQuestions(project.questions).length },
  ] as const;

  return (
    <div className="animate-rise">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Projects
      </Link>
      <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-balance break-words">
            {project.title}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Analyzed{" "}
            {new Date(project.created_at).toLocaleDateString(undefined, { dateStyle: "medium" })}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <CopyButton
            text={() => briefMarkdown(project)}
            label="Copy Markdown"
            disabled={dirty}
            className={EXPORT_BUTTON}
          />
          <DownloadPdf project={project} disabled={dirty} />
          <DeleteProject
            project={project}
            onDeleted={() => navigate({ to: "/projects", ignoreBlocker: true })}
          />
          {dirty ? (
            <p className="w-full text-sm text-muted-foreground">
              Save your changes to export them.
            </p>
          ) : null}
        </div>
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => void navigate({ to: ".", search: { tab: value }, replace: true })}
        className="mt-6"
      >
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList className="h-11 bg-secondary">
            {tabs.map(({ value, label, count }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="h-9 gap-1.5 px-2.5 data-[state=active]:bg-card data-[state=active]:text-primary sm:px-4"
              >
                {label}
                {count === null ? null : (
                  <span className="text-xs text-muted-foreground tabular-nums max-sm:hidden">
                    {count}
                  </span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="requirements" className="mt-5">
          <RequirementsTab project={project} />
        </TabsContent>
        <TabsContent value="brief" className="mt-5">
          {draft ? (
            <BriefEditor
              draft={draft}
              onChange={setDraft}
              onSave={saveDraft}
              onCancel={() => (dirty ? setDiscarding(true) : setDraft(null))}
              saving={saving}
            />
          ) : (
            <BriefView project={project} onEdit={() => setDraft(draftOf(project))} />
          )}
        </TabsContent>
        <TabsContent value="checklist" className="mt-5">
          <ChecklistTab
            deliverables={project.deliverables}
            onToggle={(id, done) =>
              updates.change((current) => ({
                deliverables: current.deliverables.map((d) => (d.id === id ? { ...d, done } : d)),
              }))
            }
          />
        </TabsContent>
        <TabsContent value="questions" className="mt-5">
          <QuestionsTab
            questions={project.questions}
            onAnswered={(id, answered) =>
              updates.change((current) => ({
                questions: current.questions.map((q) => (q.id === id ? { ...q, answered } : q)),
              }))
            }
          />
        </TabsContent>
      </Tabs>

      <AlertDialog open={discarding || blocker.status === "blocked"}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard your changes?</AlertDialogTitle>
            <AlertDialogDescription>
              Your edits to this brief haven't been saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setDiscarding(false);
                blocker.reset?.();
              }}
            >
              Keep editing
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setDiscarding(false);
                setDraft(null);
                blocker.proceed?.();
              }}
            >
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DownloadPdf({ project, disabled }: { project: Project; disabled: boolean }) {
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      // The PDF code is large, so it loads only when someone exports.
      const { briefPdf } = await import("@/lib/brief/pdf");
      const bytes = await briefPdf(project);
      if (bytes) {
        await deliverFile(
          new Blob([bytes], { type: "application/pdf" }),
          exportFilename(project.title, "pdf"),
        );
      } else {
        toast("Choose “Save as PDF” in the print window to keep this brief's letters intact.");
        const { printBrief } = await import("@/lib/brief/print");
        printBrief(project);
      }
    } catch (error) {
      console.error(error);
      toast.error("The PDF couldn't be created. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button onClick={download} disabled={busy || disabled} className={EXPORT_BUTTON}>
      {busy ? (
        <LoaderCircle className="animate-spin" aria-hidden="true" />
      ) : (
        <Download aria-hidden="true" />
      )}
      {busy ? "Preparing PDF…" : "Download PDF"}
    </Button>
  );
}
