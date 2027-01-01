import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import type { Project } from "@/lib/brief/schema";
import { updateProject } from "@/lib/projects.functions";
import { projectQuery } from "@/lib/queries";

export type ProjectPatch = Partial<Pick<Project, "title" | "brief" | "deliverables" | "questions">>;

/** Saves changes to one project. Saves run in order, so quick clicks never overwrite each other. */
export function useProjectUpdates(id: string) {
  const queryClient = useQueryClient();
  const save = useServerFn(updateProject);
  const mutationKey = ["update-project", id];
  const { queryKey } = projectQuery(id);

  const mutation = useMutation({
    mutationKey,
    scope: { id: `project-${id}` },
    mutationFn: async (patch: ProjectPatch) => {
      const saved = await save({ data: { id, ...patch } });
      if (!saved) throw new Error("This project no longer exists");
      return saved;
    },
    onSuccess: (saved) => {
      // While later saves are queued, the cache already shows them.
      if (queryClient.isMutating({ mutationKey }) === 1) queryClient.setQueryData(queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ["projects", "dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["projects", "list"] });
    },
    onError: () => {
      toast.error("Your change couldn't be saved. Please try again.");
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  /** Shows the change at once and saves it in the background. */
  const change = (patch: (current: Project) => ProjectPatch) => {
    const current = queryClient.getQueryData(queryKey);
    if (!current) return;
    const next = patch(current);
    void queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, { ...current, ...next });
    mutation.mutate(next);
  };

  return { save: mutation.mutateAsync, change };
}
