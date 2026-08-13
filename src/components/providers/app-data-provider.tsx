"use client";

import { createContext, useContext, useMemo, useState } from "react";
import type {
  AppData,
  RecordEntry,
  RecordMutation,
  RosterCommitResult,
  Student,
  TaskItem,
} from "@/lib/domain/types";
import { needsTeacherReview } from "@/lib/domain/review";

interface AppDataContextValue extends AppData {
  displayName: (student: Student) => string;
  setPseudonymMode: (value: boolean) => void;
  mergeRoster: (result: RosterCommitResult) => void;
  mergeRecords: (records: RecordEntry[]) => void;
  upsertRecord: (record: RecordEntry) => void;
  upsertTask: (task: TaskItem) => void;
  applyRecordMutation: (mutation: RecordMutation) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function upsertById<T extends { id: string }>(items: T[], item: T, prepend = false): T[] {
  const exists = items.some((current) => current.id === item.id);
  if (exists) return items.map((current) => current.id === item.id ? item : current);
  return prepend ? [item, ...items] : [...items, item];
}

function withRecord(current: AppData, record: RecordEntry): AppData {
  const previous = current.reviewRecords.find((item) => item.id === record.id)
    ?? current.records.find((item) => item.id === record.id);
  const wasReview = previous ? needsTeacherReview(previous) : false;
  const isReview = needsTeacherReview(record);
  const reviewRecords = isReview
    ? upsertById(current.reviewRecords, record, true)
      .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
      .slice(0, 20)
    : current.reviewRecords.filter((item) => item.id !== record.id);

  return {
    ...current,
    records: upsertById(current.records, record, true),
    reviewRecords,
    reviewCount: Math.max(0, current.reviewCount + Number(isReview) - Number(wasReview)),
  };
}

export function AppDataProvider({ initialData, children }: { initialData: AppData; children: React.ReactNode }) {
  const [data, setData] = useState(initialData);

  const value = useMemo<AppDataContextValue>(() => ({
    ...data,
    displayName: (student) => data.pseudonymMode
      ? `학생${String(student.number).padStart(2, "0")}`
      : student.name,
    setPseudonymMode: (pseudonymMode) => {
      setData((current) => ({ ...current, pseudonymMode }));
    },
    mergeRoster: (result) => {
      setData((current) => {
        const sameClass = current.workspace.activeClassId === result.classId;
        const students = sameClass
          ? result.students.reduce(
            (items, student) => upsertById(items, student),
            current.students,
          ).toSorted((a, b) => a.number - b.number)
          : result.students.toSorted((a, b) => a.number - b.number);
        return {
          ...current,
          workspace: {
            ...current.workspace,
            activeClassId: result.classId,
            academicYear: result.academicYear,
            grade: result.grade,
            className: result.className,
          },
          students,
          records: sameClass ? current.records : [],
          recordsHasMore: sameClass ? current.recordsHasMore : false,
          reviewRecords: sameClass ? current.reviewRecords : [],
          reviewCount: sameClass ? current.reviewCount : 0,
          tasks: sameClass ? current.tasks : current.tasks.filter((task) => task.scope === "부서"),
        };
      });
    },
    mergeRecords: (records) => {
      setData((current) => ({
        ...current,
        records: records.reduce(
          (items, record) => upsertById(items, record),
          current.records,
        ).toSorted((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)),
      }));
    },
    upsertRecord: (record) => {
      setData((current) => withRecord(current, record));
    },
    upsertTask: (task) => {
      setData((current) => ({
        ...current,
        tasks: upsertById(current.tasks, task),
      }));
    },
    applyRecordMutation: (mutation) => {
      setData((current) => {
        const next = withRecord(current, mutation.record);
        return {
          ...next,
          tasks: mutation.task ? upsertById(next.tasks, mutation.task) : next.tasks,
        };
      });
    },
  }), [data]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error("useAppData must be used within AppDataProvider");
  return value;
}
