import type { Requirement } from "./schema";

export type Segment = { text: string; requirementIds: string[] };

/** Splits the client's message at the edges of every quoted passage. */
export function segmentSource(
  source: string,
  requirements: Pick<Requirement, "id" | "quote">[],
): Segment[] {
  const ranges = requirements.flatMap(({ id, quote }) => {
    const start = quote ? source.indexOf(quote) : -1;
    return quote && start !== -1 ? [{ id, start, end: start + quote.length }] : [];
  });
  const edges = [...new Set([0, source.length, ...ranges.flatMap((r) => [r.start, r.end])])].sort(
    (a, b) => a - b,
  );

  return edges.slice(0, -1).flatMap((start, i) => {
    const end = edges[i + 1] ?? source.length;
    if (end === start) return [];
    const requirementIds = ranges.filter((r) => r.start <= start && r.end >= end).map((r) => r.id);
    return [{ text: source.slice(start, end), requirementIds }];
  });
}
