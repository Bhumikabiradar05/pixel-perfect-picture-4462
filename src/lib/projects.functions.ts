import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { projectSchema, projectUpdateSchema, type ProjectSummary } from "@/lib/brief/schema";

const SUMMARY_COLUMNS =
  "id, title, confirmed_count, unclear_count, missing_count, pending_question_count, deliverable_count, deliverable_done_count, updated_at";
const PROJECT_COLUMNS =
  "id, title, client_request, requirements, brief, deliverables, questions, discarded_count, created_at, updated_at";
const PAGE_SIZE = 12;

// Generated columns are typed as nullable although they are always set.
function toSummary(row: {
  [K in keyof ProjectSummary]: ProjectSummary[K] | null;
}): ProjectSummary {
  return {
    id: row.id ?? "",
    title: row.title ?? "",
    confirmed_count: row.confirmed_count ?? 0,
    unclear_count: row.unclear_count ?? 0,
    missing_count: row.missing_count ?? 0,
    pending_question_count: row.pending_question_count ?? 0,
    deliverable_count: row.deliverable_count ?? 0,
    deliverable_done_count: row.deliverable_done_count ?? 0,
    updated_at: row.updated_at ?? "",
  };
}

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [stats, recent] = await Promise.all([
      context.supabase.rpc("project_stats").single(),
      context.supabase
        .from("projects")
        .select(SUMMARY_COLUMNS)
        .order("updated_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(5),
    ]);
    if (stats.error) throw stats.error;
    if (recent.error) throw recent.error;
    return {
      totalBriefs: stats.data.total_briefs,
      confirmedRequirements: stats.data.confirmed_requirements,
      pendingQuestions: stats.data.pending_questions,
      recent: recent.data.map(toSummary),
    };
  });

export const listProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ q: z.string().max(200), page: z.number().int().min(1).max(10_000) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const from = (data.page - 1) * PAGE_SIZE;
    let query = context.supabase.from("projects").select(SUMMARY_COLUMNS, { count: "exact" });
    if (data.q) query = query.ilike("title", `%${data.q.replace(/[\\%_]/g, "\\$&")}%`);
    const {
      data: rows,
      error,
      count,
    } = await query
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
    // Asking for a page past the end is an empty page, not a failure.
    if (error?.code === "PGRST103") return { projects: [], total: 0, pageCount: 0 };
    if (error) throw error;
    const total = count ?? 0;
    return { projects: rows.map(toSummary), total, pageCount: Math.ceil(total / PAGE_SIZE) };
  });

export const getProject = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    if (!z.string().uuid().safeParse(data.id).success) return null;
    const { data: row, error } = await context.supabase
      .from("projects")
      .select(PROJECT_COLUMNS)
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw error;
    return row ? projectSchema.parse(row) : null;
  });

export const updateProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => projectUpdateSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("projects")
      .update({
        ...(data.title !== undefined && { title: data.title }),
        ...(data.brief && { brief: data.brief }),
        ...(data.deliverables && { deliverables: data.deliverables }),
        ...(data.questions && { questions: data.questions }),
      })
      .eq("id", data.id)
      .select(PROJECT_COLUMNS)
      .maybeSingle();
    if (error) throw error;
    return row ? projectSchema.parse(row) : null;
  });

export const deleteProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("projects").delete().eq("id", data.id);
    if (error) throw error;
    return { id: data.id };
  });
