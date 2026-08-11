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

interface AppDataContextValue extends AppData {
  displayName: (student: Student) => string;
  setPseudonymMode: (value: boolean) => void;
  mergeRoster: (result: RosterCommitResult) => void;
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
          tasks: sameClass ? current.tasks : current.tasks.filter((task) => task.scope === "부서"),
        };
      });
    },
    upsertRecord: (record) => {
      setData((current) => ({
        ...current,
        records: upsertById(current.records, record, true),
      }));
    },
    upsertTask: (task) => {
      setData((current) => ({
        ...current,
        tasks: upsertById(current.tasks, task),
      }));
    },
    applyRecordMutation: (mutation) => {
      setData((current) => ({
        ...current,
        records: upsertById(current.records, mutation.record, true),
        tasks: mutation.task ? upsertById(current.tasks, mutation.task) : current.tasks,
      }));
    },
  }), [data]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error("useAppData must be used within AppDataProvider");
  return value;
}
