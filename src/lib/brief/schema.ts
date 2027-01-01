import { z } from "zod";

export const TO_BE_CONFIRMED = "To be confirmed";
export const MIN_REQUEST_LENGTH = 40;
export const MAX_REQUEST_LENGTH = 20_000;

const line = z.string().trim().max(2000);

const itemSchema = z.object({ id: z.string().max(64), text: line });

const factSchema = z.object({
  value: line,
  quote: z.string().max(4000).nullable(),
});

export const requirementSchema = z.object({
  id: z.string(),
  title: z.string(),
  detail: z.string(),
  category: z.enum(["functional", "technical"]),
  status: z.enum(["confirmed", "unclear", "missing"]),
  quote: z.string().nullable(),
  reason: z.string(),
});

export const briefSchema = z.object({
  overview: z.string().max(10_000),
  objectives: z.array(itemSchema).max(100),
  scope: z.array(itemSchema).max(100),
  functional: z.array(itemSchema).max(200),
  technical: z.array(itemSchema).max(200),
  budget: factSchema,
  timeline: factSchema,
  assumptions: z.array(itemSchema).max(100),
});

export const deliverableSchema = itemSchema.extend({
  quote: z.string().max(4000).nullable(),
  done: z.boolean(),
});

export const questionSchema = z.object({
  id: z.string().max(64),
  question: line,
  why: z.string().max(2000),
  priority: z.enum(["high", "medium", "low"]),
  answered: z.boolean(),
});

export const projectSchema = z.object({
  id: z.string(),
  title: z.string(),
  client_request: z.string(),
  requirements: z.array(requirementSchema),
  brief: briefSchema,
  deliverables: z.array(deliverableSchema),
  questions: z.array(questionSchema),
  discarded_count: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const projectUpdateSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(200).optional(),
  brief: briefSchema.optional(),
  deliverables: z.array(deliverableSchema).max(200).optional(),
  questions: z.array(questionSchema).max(200).optional(),
});

export type Item = z.infer<typeof itemSchema>;
export type Fact = z.infer<typeof factSchema>;
export type Requirement = z.infer<typeof requirementSchema>;
export type RequirementStatus = Requirement["status"];
export type Brief = z.infer<typeof briefSchema>;
export type Deliverable = z.infer<typeof deliverableSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Project = z.infer<typeof projectSchema>;

export type ProjectSummary = {
  id: string;
  title: string;
  confirmed_count: number;
  unclear_count: number;
  missing_count: number;
  pending_question_count: number;
  deliverable_count: number;
  deliverable_done_count: number;
  updated_at: string;
};
