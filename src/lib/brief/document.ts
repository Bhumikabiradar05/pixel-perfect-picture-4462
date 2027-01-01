import {
  TO_BE_CONFIRMED,
  type Deliverable,
  type Fact,
  type Project,
  type Question,
} from "./schema";

export type DocumentSection = {
  heading: string;
  paragraph?: string;
  /** The client's own words behind the paragraph. */
  quote?: string;
  bullets?: { text: string; done?: boolean }[];
};

export const pendingQuestions = (questions: Question[]) => questions.filter((q) => !q.answered);

export function completionPercentage(deliverables: Pick<Deliverable, "done">[]) {
  if (deliverables.length === 0) return 0;
  return Math.round((deliverables.filter((d) => d.done).length / deliverables.length) * 100);
}

const list = (heading: string, items: { text: string; done?: boolean }[]): DocumentSection =>
  items.length > 0
    ? {
        heading,
        bullets: items.map(({ text, done }) => (done === undefined ? { text } : { text, done })),
      }
    : { heading, paragraph: TO_BE_CONFIRMED };

const fact = (heading: string, { value, quote }: Fact): DocumentSection => ({
  heading,
  paragraph: value.trim() || TO_BE_CONFIRMED,
  ...(quote ? { quote } : {}),
});

/** The brief in reading order; both exports are rendered from this. */
export function briefDocument(
  project: Pick<Project, "brief" | "deliverables" | "questions">,
): DocumentSection[] {
  const { brief, deliverables, questions } = project;
  const pending = pendingQuestions(questions);
  return [
    { heading: "Project overview", paragraph: brief.overview.trim() || TO_BE_CONFIRMED },
    list("Objectives", brief.objectives),
    list("Scope", brief.scope),
    list("Functional requirements", brief.functional),
    list("Technical requirements", brief.technical),
    list("Deliverables", deliverables),
    fact("Budget", brief.budget),
    fact("Timeline", brief.timeline),
    brief.assumptions.length > 0
      ? list("Assumptions", brief.assumptions)
      : { heading: "Assumptions", paragraph: "None recorded" },
    pending.length > 0
      ? list(
          "Pending clarifications",
          pending.map((q) => ({ text: q.question })),
        )
      : { heading: "Pending clarifications", paragraph: "None" },
  ];
}

const oneLine = (text: string) => text.replace(/\s*\n\s*/g, " ").trim();

export const checklistText = (deliverables: Deliverable[]) =>
  deliverables.map((d) => `- [${d.done ? "x" : " "}] ${oneLine(d.text)}`).join("\n");

export const questionsText = (questions: Question[]) =>
  questions.map((q, i) => `${i + 1}. ${oneLine(q.question)}`).join("\n");

export function briefMarkdown(
  project: Pick<Project, "title" | "brief" | "deliverables" | "questions">,
) {
  const parts = [`# ${oneLine(project.title)}`];
  for (const section of briefDocument(project)) {
    parts.push(`## ${section.heading}`);
    if (section.paragraph) parts.push(section.paragraph);
    if (section.quote) parts.push(`> Client: "${oneLine(section.quote)}"`);
    if (section.bullets) {
      parts.push(
        section.bullets
          .map(({ text, done }) => {
            const box = done === undefined ? "" : done ? "[x] " : "[ ] ";
            return `- ${box}${oneLine(text)}`;
          })
          .join("\n"),
      );
    }
  }
  return `${parts.join("\n\n")}\n`;
}

export function exportFilename(title: string, extension: string) {
  const slug = title
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "project"}-brief.${extension}`;
}
