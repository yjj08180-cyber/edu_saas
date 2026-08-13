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

export const recordPagePayloadSchema = z.object({
  records: z.array(recordPayloadSchema),
  hasMore: z.boolean(),
  nextCursor: z.object({
    createdAt: z.string(),
    id: z.string().uuid(),
  }).nullable().transform((value) => value ?? undefined),
});

export const rosterCommitPayloadSchema = z.object({
  imported: z.number().int().nonnegative(),
  classId: z.string().uuid(),
  students: z.array(studentPayloadSchema),
});

export const classSubjectPayloadSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(40),
  semester: z.union([z.literal(1), z.literal(2)]),
  displayOrder: z.number().int().nonnegative(),
  active: z.boolean(),
});

export const draftEnrollmentPayloadSchema = z.object({
  id: z.string().min(1),
  enrollmentId: z.string().min(1),
  number: z.number().int().positive(),
  name: z.string().min(1).max(30),
  grade: z.number().int().min(1).max(6),
  className: z.string().min(1).max(20),
  status: z.enum(["active", "inactive", "transferred"]),
});

export const studentRecordDraftBlockPayloadSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1).max(1500),
  origin: z.enum(["template", "manual"]),
  tagName: z.string().min(1).max(24),
  evidenceRecordIds: z.array(z.string().min(1)).min(1),
});

export const studentRecordDraftPayloadSchema = z.object({
  id: z.string().min(1),
  classSubjectId: z.string().min(1),
  enrollmentId: z.string().min(1),
  observation: z.string().max(2000),
  achievementStandard: z.string().max(1000),
  teacherRequest: z.string().max(1000),
  status: z.enum(["draft", "confirmed"]),
  version: z.number().int().positive(),
  confirmedAt: nullableString,
  updatedAt: z.string().optional(),
  blocks: z.array(studentRecordDraftBlockPayloadSchema).max(20),
});

export const studentRecordWorkspacePayloadSchema = z.object({
  semester: z.union([z.literal(1), z.literal(2)]),
  subjects: z.array(classSubjectPayloadSchema),
  enrollments: z.array(draftEnrollmentPayloadSchema),
  drafts: z.array(studentRecordDraftPayloadSchema),
  evidenceRecords: z.array(recordPayloadSchema),
});

export const studentRecordExportRowsPayloadSchema = z.array(z.object({
  number: z.number().int().positive(),
  name: z.string().min(1).max(30),
  subject: z.string().min(1).max(40),
  content: z.string().min(1),
  byteCount: z.number().int().nonnegative().max(1500),
}));

export const appDataPayloadSchema = z.object({
  activeClassId: z.string().uuid().nullable(),
  academicYear: z.number().int().nullable(),
  grade: z.number().int().nullable(),
  className: z.string().nullable(),
  pseudonymMode: z.boolean(),
  students: z.array(studentPayloadSchema),
  records: z.array(recordPayloadSchema),
  recordsHasMore: z.boolean().default(false),
  reviewRecords: z.array(recordPayloadSchema).default([]),
  reviewCount: z.number().int().nonnegative().default(0),
  tasks: z.array(taskPayloadSchema),
});
