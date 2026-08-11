"use client";

import { createContext, useContext, useMemo, useState } from "react";
import { addCalendarDays, nowSeoulIso } from "@/lib/domain/date";
import type {
  AiSuggestion,
  AppData,
  RecordCategory,
  RecordEntry,
  RecordSource,
  RosterRow,
  Student,
  TaskItem,
  TaskStatus,
} from "@/lib/domain/types";

interface AddRecordInput {
  rawText: string;
  summary: string;
  studentIds: string[];
  category: RecordCategory;
  source: RecordSource;
  tags: string[];
  occurredAt?: string;
  reviewStatus?: RecordEntry["reviewStatus"];
  suggestion?: AiSuggestion;
}

interface AppDataContextValue extends AppData {
  displayName: (student: Student) => string;
  setPseudonymMode: (value: boolean) => void;
  addStudent: (name: string, number: number) => void;
  importRoster: (rows: RosterRow[]) => void;
  addRecord: (input: AddRecordInput) => RecordEntry;
  updateRecord: (recordId: string, patch: Partial<RecordEntry>) => void;
  updateRecordReview: (recordId: string, status: RecordEntry["reviewStatus"]) => void;
  addTask: (task: Omit<TaskItem, "id" | "createdAt" | "statusChangedAt">) => TaskItem;
  updateTaskStatus: (taskId: string, status: TaskStatus) => void;
  postponeTask: (taskId: string) => void;
  toggleChecklist: (taskId: string, studentId: string) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ initialData, children }: { initialData: AppData; children: React.ReactNode }) {
  const [data, setData] = useState(initialData);

  const value = useMemo<AppDataContextValue>(() => ({
    ...data,
    displayName: (student) => data.pseudonymMode ? `학생${String(student.number).padStart(2, "0")}` : student.name,
    setPseudonymMode: (pseudonymMode) => setData((current) => ({ ...current, pseudonymMode })),
    addStudent: (name, number) => setData((current) => ({
      ...current,
      students: [...current.students, {
        id: crypto.randomUUID(), number, name, grade: current.workspace.grade,
        className: current.workspace.className, tags: [], active: true,
      }].sort((a, b) => a.number - b.number),
    })),
    importRoster: (rows) => setData((current) => ({
      ...current,
      students: rows.filter((row) => !row.excluded && !row.conflict).map((row) => ({
        id: crypto.randomUUID(), number: row.number, name: row.name, grade: row.grade,
        className: row.className, tags: [], active: true,
      })).sort((a, b) => a.number - b.number),
    })),
    addRecord: (input) => {
      const record: RecordEntry = {
        id: input.suggestion?.recordId ?? crypto.randomUUID(),
        studentIds: input.studentIds,
        category: input.category,
        rawText: input.rawText,
        summary: input.summary,
        occurredAt: input.occurredAt ?? nowSeoulIso(),
        createdAt: nowSeoulIso(),
        reviewStatus: input.reviewStatus ?? "확정",
        source: input.source,
        tags: input.tags,
      };
      setData((current) => ({ ...current, records: [record, ...current.records] }));
      return record;
    },
    updateRecord: (recordId, patch) => setData((current) => ({
      ...current,
      records: current.records.map((record) => record.id === recordId ? { ...record, ...patch } : record),
    })),
    updateRecordReview: (recordId, reviewStatus) => setData((current) => ({
      ...current,
      records: current.records.map((record) => record.id === recordId ? { ...record, reviewStatus } : record),
    })),
    addTask: (task) => {
      const created: TaskItem = { ...task, id: crypto.randomUUID(), createdAt: nowSeoulIso(), statusChangedAt: nowSeoulIso() };
      setData((current) => ({ ...current, tasks: [...current.tasks, created] }));
      return created;
    },
    updateTaskStatus: (taskId, status) => setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) => task.id === taskId ? { ...task, status, statusChangedAt: nowSeoulIso() } : task),
    })),
    postponeTask: (taskId) => setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) => task.id === taskId && task.dueDate
        ? { ...task, dueDate: addCalendarDays(task.dueDate, 1) }
        : task),
    })),
    toggleChecklist: (taskId, studentId) => setData((current) => ({
      ...current,
      tasks: current.tasks.map((task) => task.id === taskId ? {
        ...task,
        checklist: task.checklist?.map((item) => item.studentId === studentId
          ? { ...item, done: !item.done, completedAt: !item.done ? nowSeoulIso() : undefined }
          : item),
      } : task),
    })),
  }), [data]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error("useAppData must be used within AppDataProvider");
  return value;
}
