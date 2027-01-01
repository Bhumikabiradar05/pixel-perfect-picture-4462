import { supabase } from "@/integrations/supabase/client";

export type AnalysisEvent =
  | { type: "progress"; requirements: number; questions: number; writingBrief: boolean }
  | { type: "done"; projectId: string }
  | { type: "error"; message: string };

export type AnalysisProgress = Omit<Extract<AnalysisEvent, { type: "progress" }>, "type">;

const INTERRUPTED =
  "The connection dropped before the analysis arrived. Check your projects before trying again.";

/** Runs an analysis on the server and resolves with the saved project's id. */
export async function requestAnalysis(
  clientRequest: string,
  onProgress: (progress: AnalysisProgress) => void,
): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Please log in again.");

  let response: Response;
  try {
    response = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${data.session.access_token}`,
      },
      body: JSON.stringify({ clientRequest }),
    });
  } catch {
    throw new Error("You seem to be offline. Check your connection and try again.");
  }
  if (!response.ok || !response.body) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? "The analysis couldn't start. Please try again.");
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const chunk = await reader.read().catch(() => {
      throw new Error(INTERRUPTED);
    });
    if (chunk.done) throw new Error(INTERRUPTED);
    buffer += chunk.value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      const event = JSON.parse(line) as AnalysisEvent;
      if (event.type === "done") return event.projectId;
      if (event.type === "error") throw new Error(event.message);
      const { type: _type, ...progress } = event;
      onProgress(progress);
    }
  }
}
