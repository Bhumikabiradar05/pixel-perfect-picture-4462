import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { briefMarkdown, completionPercentage } from "./document";
import { findQuote, groundAnalysis, type RawAnalysis } from "./grounding";
import { segmentSource } from "./highlight";
import { briefPdf } from "./pdf";

const source = `We need an online shop.\nOur budget is around 5k and it’s needed by the end of June. Maybe a blog?`;

const raw = (over: Partial<RawAnalysis> = {}): RawAnalysis => ({
  is_client_request: true,
  title: "Online shop",
  overview: "The client needs an online shop. It will have 300 products.",
  requirements: [],
  objectives: [],
  scope: [],
  deliverables: [],
  budget: { value: null, quote: null },
  timeline: { value: null, quote: null },
  assumptions: [],
  questions: [],
  ...over,
});
const requirement = (over: Partial<RawAnalysis["requirements"][number]>) => ({
  title: "Shop",
  detail: "Customers can buy online.",
  category: "functional" as const,
  status: "confirmed" as const,
  quote: "We need an online shop" as string | null,
  reason: "",
  ...over,
});

describe("evidence rules", () => {
  it("returns the client's exact wording for a quotation", () => {
    expect(findQuote(source, `"it's needed by the end of june"`)).toBe(
      "it’s needed by the end of June",
    );
  });

  it("rejects wording the client never wrote", () => {
    expect(findQuote(source, "We need a mobile app")).toBeNull();
    expect(findQuote(source, "line sho")).toBeNull();
  });

  it("drops requirements whose quotation is invented", () => {
    const result = groundAnalysis(
      raw({ requirements: [requirement({}), requirement({ quote: "We want a mobile app" })] }),
      source,
    );
    expect(result.requirements.map((r) => r.quote)).toEqual(["We need an online shop"]);
    expect(result.brief.functional).toHaveLength(1);
    expect(result.discardedCount).toBe(1);
  });

  it("never attaches a quotation to a missing requirement", () => {
    const result = groundAnalysis(
      raw({ requirements: [requirement({ status: "missing", quote: "We need an online shop" })] }),
      source,
    );
    expect(result.requirements[0]?.quote).toBeNull();
  });

  it("shows To be confirmed when there is no budget or deadline evidence", () => {
    const { brief } = groundAnalysis(
      raw({ budget: { value: "$9,000", quote: "We can spend $9,000" } }),
      source,
    );
    expect(brief.budget).toEqual({ value: "To be confirmed", quote: null });
    expect(brief.timeline).toEqual({ value: "To be confirmed", quote: null });
  });

  it("uses the client's own words when a budget adds a figure or currency", () => {
    const quote = "Our budget is around 5k";
    for (const value of ["Around 5,000", "$5k"]) {
      expect(groundAnalysis(raw({ budget: { value, quote } }), source).brief.budget.value).toBe(
        quote,
      );
    }
  });

  it("removes overview sentences with numbers the client never gave", () => {
    expect(groundAnalysis(raw(), source).brief.overview).toBe("The client needs an online shop.");
  });
});

describe("source highlighting", () => {
  it("rebuilds the message and marks overlapping quotations", () => {
    const segments = segmentSource("one two three", [
      { id: "a", quote: "one two" },
      { id: "b", quote: "two three" },
    ]);
    expect(segments.map((s) => s.text).join("")).toBe("one two three");
    expect(segments.find((s) => s.text === "two")?.requirementIds).toEqual(["a", "b"]);
  });
});

describe("deliverables and export", () => {
  const project = {
    ...groundAnalysis(
      raw({
        deliverables: [{ text: "Online shop", quote: "We need an online shop" }],
        questions: [
          { question: "Which products?", why: "", priority: "high" },
          { question: "Who writes?", why: "", priority: "low" },
        ],
      }),
      source,
    ),
  };

  it("calculates the completion percentage", () => {
    expect(completionPercentage([])).toBe(0);
    expect(completionPercentage([{ done: true }, { done: false }, { done: false }])).toBe(33);
  });

  it("exports every brief section, leaving out answered questions", () => {
    const markdown = briefMarkdown({
      ...project,
      questions: project.questions.map((q) => ({ ...q, answered: q.priority === "low" })),
    });
    expect(markdown.match(/^## .+$/gm)).toEqual([
      "## Project overview",
      "## Objectives",
      "## Scope",
      "## Functional requirements",
      "## Technical requirements",
      "## Deliverables",
      "## Budget",
      "## Timeline",
      "## Assumptions",
      "## Pending clarifications",
    ]);
    expect(markdown).toContain("## Budget\n\nTo be confirmed");
    expect(markdown).toContain("- [ ] Online shop");
    expect(markdown).toContain("Which products?");
    expect(markdown).not.toContain("Who writes?");
  });

  it("builds a PDF with the rupee sign, and declines scripts it would garble", async () => {
    const font = async (name: string) => new Uint8Array(await readFile(`public/fonts/${name}.ttf`));
    const pdf = await briefPdf({ ...project, title: "Café shop ₹50,000 😀" }, font);
    expect(new TextDecoder().decode(pdf?.slice(0, 5))).toBe("%PDF-");
    expect(await briefPdf({ ...project, title: "फूलों की दुकान" }, font)).toBeNull();
  });
});
