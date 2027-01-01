import { queryOptions } from "@tanstack/react-query";

import { getDashboard, getProject, listProjects } from "@/lib/projects.functions";

/** Every project read lives under ["projects"], so one invalidation refreshes them all. */
export const dashboardQuery = () =>
  queryOptions({ queryKey: ["projects", "dashboard"], queryFn: () => getDashboard() });

export const projectListQuery = (q: string, page: number) =>
  queryOptions({
    queryKey: ["projects", "list", { q, page }],
    queryFn: () => listProjects({ data: { q, page } }),
  });

export const projectQuery = (id: string) =>
  queryOptions({
    queryKey: ["projects", "detail", id],
    queryFn: () => getProject({ data: { id } }),
  });
