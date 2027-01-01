import { Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";

import type { ProjectSummary } from "@/lib/brief/schema";

import { DeleteProject } from "./delete-project";

const counted = (n: number, singular: string, plural = `${singular}s`) =>
  `${n} ${n === 1 ? singular : plural}`;

export function ProjectList({ projects }: { projects: ProjectSummary[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-panel">
      {projects.map((project) => (
        <li
          key={project.id}
          className="group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 transition-colors hover:bg-accent/50 sm:px-5"
        >
          <div className="min-w-0">
            <Link
              to="/projects/$projectId"
              params={{ projectId: project.id }}
              className="block truncate font-semibold after:absolute after:inset-0 focus-visible:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
            >
              {project.title}
            </Link>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-muted-foreground">
              <span className="font-medium text-primary">{project.confirmed_count} confirmed</span>
              <span>{counted(project.pending_question_count, "pending question")}</span>
              <span>
                {project.deliverable_done_count}/{project.deliverable_count} deliverables done
              </span>
              <span>
                Updated {formatDistanceToNow(new Date(project.updated_at), { addSuffix: true })}
              </span>
            </p>
          </div>
          <div className="relative">
            <DeleteProject project={project} />
          </div>
        </li>
      ))}
    </ul>
  );
}
