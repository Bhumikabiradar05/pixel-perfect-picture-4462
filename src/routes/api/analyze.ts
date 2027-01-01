import { createClient } from "@supabase/supabase-js";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";
import { AnalysisError, analyzeRequest } from "@/lib/analysis.server";
import type { AnalysisEvent } from "@/lib/analysis-client";
import { MAX_REQUEST_LENGTH, MIN_REQUEST_LENGTH } from "@/lib/brief/schema";

const bodySchema = z.object({
  clientRequest: z.string().trim().min(MIN_REQUEST_LENGTH).max(MAX_REQUEST_LENGTH),
});

const failure = (status: number, message: string) => Response.json({ message }, { status });

export const Route = createFileRoute("/api/analyze")({
  server: {
    handlers: {
      // Streams newline-delimited JSON so a long analysis keeps reporting progress.
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key) throw new Error("Backend settings are missing");
        if (!token || token.split(".").length !== 3) return failure(401, "Please log in again.");

        const supabase = createClient<Database>(url, key, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: auth } = await supabase.auth.getClaims(token);
        const userId = auth?.claims.sub;
        if (!userId) return failure(401, "Please log in again.");

        const body = bodySchema.safeParse(await request.json().catch(() => null));
        if (!body.success) {
          return failure(
            400,
            `The request must be between ${MIN_REQUEST_LENGTH} and ${MAX_REQUEST_LENGTH.toLocaleString("en")} characters.`,
          );
        }
        const { clientRequest } = body.data;

        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            const send = (event: AnalysisEvent) => {
              try {
                controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
              } catch {
                // The visitor left; the analysis still finishes and is saved.
              }
            };
            try {
              send({ type: "progress", requirements: 0, questions: 0, writingBrief: false });
              const analysis = await analyzeRequest(clientRequest, (progress) =>
                send({ type: "progress", ...progress }),
              );
              const { data, error } = await supabase
                .from("projects")
                .insert({
                  user_id: userId,
                  title: analysis.title,
                  client_request: clientRequest,
                  requirements: analysis.requirements,
                  brief: analysis.brief,
                  deliverables: analysis.deliverables,
                  questions: analysis.questions,
                  discarded_count: analysis.discardedCount,
                })
                .select("id")
                .single();
              if (error) throw error;
              send({ type: "done", projectId: data.id });
            } catch (error) {
              if (!(error instanceof AnalysisError)) console.error("Analysis failed", error);
              send({
                type: "error",
                message:
                  error instanceof AnalysisError
                    ? error.message
                    : "The analysis couldn't be saved. Please try again.",
              });
            }
            try {
              controller.close();
            } catch {
              // Already closed by the visitor leaving.
            }
          },
        });

        return new Response(stream, {
          headers: {
            "content-type": "application/x-ndjson; charset=utf-8",
            "cache-control": "no-store",
          },
        });
      },
    },
  },
});
