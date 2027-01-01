import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { createContext, useContext, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { requestAnalysis, type AnalysisProgress } from "@/lib/analysis-client";

type Analysis = {
  text: string;
  setText: (text: string) => void;
  /** Set while an analysis runs, including after the visitor opens another page. */
  progress: AnalysisProgress | null;
  error: string | null;
  start: () => Promise<void>;
};

const AnalysisContext = createContext<Analysis | null>(null);

export function useAnalysis() {
  const value = useContext(AnalysisContext);
  if (!value) throw new Error("useAnalysis needs an AnalysisProvider");
  return value;
}

/** Keeps the typed request and a running analysis alive while people move between pages. */
export function AnalysisProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [progress, setProgress] = useState<AnalysisProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    if (progress) return;
    setError(null);
    setProgress({ requirements: 0, questions: 0, writingBrief: false });
    try {
      const projectId = await requestAnalysis(text.trim(), setProgress);
      setText("");
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
      const open = () => navigate({ to: "/projects/$projectId", params: { projectId } });
      if (router.state.location.pathname === "/new") {
        await open();
        toast.success("Your brief is ready and saved.");
      } else {
        toast.success("Your brief is ready and saved.", {
          duration: 10_000,
          action: { label: "Open", onClick: () => void open() },
        });
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Something went wrong. Try again.";
      setError(message);
      if (router.state.location.pathname !== "/new") toast.error(message);
    } finally {
      setProgress(null);
    }
  };

  return (
    <AnalysisContext value={{ text, setText, progress, error, start }}>{children}</AnalysisContext>
  );
}
