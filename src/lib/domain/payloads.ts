import { z } from "zod";
import {
  RECORD_CATEGORIES,
  RECORD_REVIEW_STATUSES,
  RECORD_SOURCES,
  TASK_IMPORTANCE,
  TASK_SCOPES,
  TASK_STATUSES,
} from "@/lib/domain/types";

const nullableString = z.string().nullable().transform((value) => value ?? undefined);

export const studentPayloadSchema = z.object({
  id: z.string().uuid(),
  enrollmentId: z.string().uuid(),
  number: z.number().int().positive(),
  name: z.string().min(1).max(30),
  grade: z.number().int().min(1).max(6),
  className: z.string().min(1).max(20),
  tags: z.array(z.string()),
  active: z.boolean(),
});

export const aiSuggestionPayloadSchema = z.object({
  recordId: z.string().uuid().optional(),
  studentIds: z.array(z.string().uuid()),
  category: z.enum(RECORD_CATEGORIES),
  summary: z.string().min(1).max(180),
  tags: z.array(z.string().max(24)).max(6),
  task: z.object({
    needed: z.boolean(),
    title: z.string().max(80),
    dueDate: z.string().nullable().optional().transform((value) => value ?? undefined),
    importance: z.enum(TASK_IMPORTANCE),
  }),
  confidence: z.coerce.number().min(0).max(1),
  provider: z.enum(["openai", "rules"]),
});

export const recordPayloadSchema = z.object({
  id: z.string().uuid(),
  classId: z.string().uuid(),
  studentIds: z.array(z.string().uuid()),
  category: z.enum(RECORD_CATEGORIES),
  rawText: z.string(),
  summary: z.string(),
  occurredAt: z.string(),
  createdAt: z.string(),
  reviewStatus: z.enum(RECORD_REVIEW_STATUSES),
  source: z.enum(RECORD_SOURCES),
  tags: z.array(z.string()),
  taskId: nullableString,
  suggestion: aiSuggestionPayloadSchema.nullable().transform((value) => value ?? undefined),
});

export const taskPayloadSchema = z.object({
  id: z.string().uuid(),
  classId: nullableString,
  title: z.string(),
  scope: z.enum(TASK_SCOPES),
  studentIds: z.array(z.string().uuid()),
  category: z.string(),
  dueDate: nullableString,
  status: z.enum(TASK_STATUSES),
  importance: z.enum(TASK_IMPORTANCE),
  statusChangedAt: z.string(),
  createdAt: z.string(),
  sourceRecordId: nullableString,
  checklist: z.array(z.object({
    studentId: z.string().uuid(),
    done: z.boolean(),
    completedAt: nullableString,
  })),
});

export const recordMutationPayloadSchema = z.object({
  record: recordPayloadSchema,
  task: taskPayloadSchema.nullable().transform((value) => value ?? undefined),
});

export const rosterCommitPayloadSchema = z.object({
  imported: z.number().int().nonnegative(),
  classId: z.string().uuid(),
  students: z.array(studentPayloadSchema),
});

export const appDataPayloadSchema = z.object({
  activeClassId: z.string().uuid().nullable(),
  academicYear: z.number().int().nullable(),
  grade: z.number().int().nullable(),
  className: z.string().nullable(),
  pseudonymMode: z.boolean(),
  students: z.array(studentPayloadSchema),
  records: z.array(recordPayloadSchema),
  tasks: z.array(taskPayloadSchema),
});
