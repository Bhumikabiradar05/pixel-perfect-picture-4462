import { z } from "zod";

import {
  TO_BE_CONFIRMED,
  type Brief,
  type Deliverable,
  type Fact,
  type Item,
  type Question,
  type Requirement,
} from "./schema";

const quotedSchema = z.object({ text: z.string(), quote: z.string().nullable() });
const rawFactSchema = z.object({ value: z.string().nullable(), quote: z.string().nullable() });

/** What the model returns, before any of it is trusted. */
export const rawAnalysisSchema = z.object({
  is_client_request: z.boolean(),
  title: z.string(),
  overview: z.string(),
  requirements: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      category: z.enum(["functional", "technical"]),
      status: z.enum(["confirmed", "unclear", "missing"]),
      quote: z.string().nullable(),
      reason: z.string(),
    }),
  ),
  objectives: z.array(quotedSchema),
  scope: z.array(quotedSchema),
  deliverables: z.array(quotedSchema),
  budget: rawFactSchema,
  timeline: rawFactSchema,
  assumptions: z.array(z.string()),
  questions: z.array(
    z.object({
      question: z.string(),
      why: z.string(),
      priority: z.enum(["high", "medium", "low"]),
    }),
  ),
});
export type RawAnalysis = z.infer<typeof rawAnalysisSchema>;

export type Analysis = {
  title: string;
  brief: Brief;
  requirements: Requirement[];
  deliverables: Deliverable[];
  questions: Question[];
  discardedCount: number;
};

const SAME_CHARACTER: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u2013": "-",
  "\u2014": "-",
};

/** Folds case, whitespace and typographic punctuation, remembering where each character came from. */
function fold(text: string) {
  let folded = "";
  const origin: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const char = text[i] ?? "";
    if (/\s/.test(char)) {
      if (folded === "" || folded.endsWith(" ")) continue;
      folded += " ";
      origin.push(i);
      continue;
    }
    const lower = (SAME_CHARACTER[char] ?? char).toLowerCase();
    // A few characters lowercase to more than one; keep the index map aligned.
    folded += lower.length === 1 ? lower : char;
    origin.push(i);
  }
  return { folded, origin };
}

const isWordCharacter = (char: string | undefined) =>
  char !== undefined && /[\p{L}\p{N}]/u.test(char);

/** Returns the client's own wording for a quotation, or null when they never wrote it. */
export function findQuote(source: string, quote: string | null): string | null {
  if (!quote) return null;
  const trimmed = quote.trim().replace(/^["'“”‘’….]+|["'“”‘’…]+$/g, "");
  const needle = fold(trimmed).folded.trim();
  if (needle.length < 3) return null;
  const { folded, origin } = fold(source);

  let at = folded.indexOf(needle);
  while (at !== -1) {
    const end = at + needle.length;
    const splitsWord =
      (isWordCharacter(folded[at - 1]) && isWordCharacter(folded[at])) ||
      (isWordCharacter(folded[end]) && isWordCharacter(folded[end - 1]));
    if (!splitsWord) {
      const from = origin[at];
      const to = origin[end - 1];
      return from === undefined || to === undefined ? null : source.slice(from, to + 1);
    }
    at = folded.indexOf(needle, at + 1);
  }
  return null;
}

const numbersIn = (text: string) =>
  (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replaceAll(",", ""));

const currenciesIn = (text: string) =>
  (text.toLowerCase().match(/[$€£₹¥]|\b(?:usd|eur|gbp|inr|aud|cad|rs)\b/g) ?? []) as string[];

/** True when a text states a number the client did not write. */
function inventsNumber(text: string, evidence: string) {
  const known = new Set(numbersIn(evidence));
  return numbersIn(text).some((n) => !known.has(n));
}

function groundFact(source: string, fact: { value: string | null; quote: string | null }): Fact {
  const quote = findQuote(source, fact.quote);
  if (!quote) return { value: TO_BE_CONFIRMED, quote: null };
  const value = fact.value?.trim();
  const knownCurrencies = currenciesIn(quote);
  const faithful =
    value &&
    !inventsNumber(value, quote) &&
    currenciesIn(value).every((c) => knownCurrencies.includes(c));
  return { value: faithful ? value : quote, quote };
}

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

/**
 * Turns the model's answer into something the app may show: quotations are
 * replaced by the client's own text, and claims without one are dropped.
 */
export function groundAnalysis(
  raw: RawAnalysis,
  source: string,
  newId: () => string = () => crypto.randomUUID(),
): Analysis {
  let discardedCount = 0;

  const requirements: Requirement[] = [];
  for (const item of raw.requirements) {
    const title = item.title.trim();
    if (!title) continue;
    if (item.status === "missing") {
      // By definition the client said nothing about it, so there is nothing to quote.
      const known = !inventsNumber(`${title} ${item.detail}`, source);
      if (known) requirements.push({ ...item, id: newId(), title, quote: null });
      else discardedCount++;
      continue;
    }
    const quote = findQuote(source, item.quote);
    if (!quote) {
      discardedCount++;
      continue;
    }
    requirements.push({
      ...item,
      id: newId(),
      title: inventsNumber(title, source) ? quote.slice(0, 80) : title,
      detail: !item.detail.trim() || inventsNumber(item.detail, source) ? quote : item.detail,
      reason: inventsNumber(item.reason, source) ? "" : item.reason,
      quote,
    });
  }

  const withEvidence = (items: RawAnalysis["scope"]) =>
    items.flatMap((item) => {
      const quote = findQuote(source, item.quote);
      if (!quote || !item.text.trim()) {
        discardedCount++;
        return [];
      }
      const text = inventsNumber(item.text, source) ? quote : item.text.trim();
      return [{ id: newId(), text, quote }];
    });
  const toItems = (items: RawAnalysis["scope"]): Item[] =>
    withEvidence(items).map(({ id, text }) => ({ id, text }));
  const confirmed = (category: Requirement["category"]): Item[] =>
    requirements
      .filter((r) => r.status === "confirmed" && r.category === category)
      .map((r) => ({ id: r.id, text: r.detail }));

  const overview = (raw.overview.match(/[^.!?।]+[.!?।]*(?:\d[^.!?।]*[.!?।]*)*\s*/g) ?? [])
    .filter((sentence) => !inventsNumber(sentence, source))
    .join("")
    .trim();

  return {
    title:
      (inventsNumber(raw.title, source) ? "" : raw.title.trim().slice(0, 200)) ||
      "Untitled project",
    requirements,
    brief: {
      overview: overview || TO_BE_CONFIRMED,
      objectives: toItems(raw.objectives),
      scope: toItems(raw.scope),
      functional: confirmed("functional"),
      technical: confirmed("technical"),
      budget: groundFact(source, raw.budget),
      timeline: groundFact(source, raw.timeline),
      assumptions: raw.assumptions
        .filter((text) => text.trim() && !inventsNumber(text, source))
        .map((text) => ({ id: newId(), text: text.trim() })),
    },
    deliverables: withEvidence(raw.deliverables).map((item) => ({ ...item, done: false })),
    questions: raw.questions
      .filter((q) => q.question.trim())
      .map((q) => ({ ...q, id: newId(), answered: false }))
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]),
    discardedCount,
  };
}
