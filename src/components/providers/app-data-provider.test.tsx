import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AppDataProvider, useAppData } from "@/components/providers/app-data-provider";
import { createDemoData } from "@/lib/mock-data";

afterEach(cleanup);

function ProviderProbe() {
  const app = useAppData();
  const firstRecord = app.records[0]!;
  return (
    <div>
      <output data-testid="record-state">{app.records.length}:{firstRecord?.id}:{firstRecord?.summary}</output>
      <output data-testid="class-state">{app.workspace.activeClassId}:{app.students.length}:{app.tasks.length}</output>
      <button onClick={() => app.upsertRecord({ ...firstRecord, summary: "DB canonical summary" })}>
        canonical record
      </button>
      <button onClick={() => app.mergeRoster({
        imported: 1,
        classId: "new-class-id",
        academicYear: 2027,
        grade: 1,
        className: "1",
        students: [{
          id: "db-student-id",
          enrollmentId: "db-enrollment-id",
          number: 1,
          name: "새 학생",
          grade: 1,
          className: "1",
          tags: [],
          active: true,
        }],
      })}>
        canonical roster
      </button>
    </div>
  );
}

describe("AppDataProvider canonical payload merging", () => {
  it("replaces a record with the same database id instead of duplicating it", () => {
    render(<AppDataProvider initialData={createDemoData()}><ProviderProbe /></AppDataProvider>);

    fireEvent.click(screen.getByRole("button", { name: "canonical record" }));

    expect(screen.getByTestId("record-state").textContent)
      .toBe("5:record-1:DB canonical summary");
  });

  it("switches class context and retains only department tasks", () => {
    render(<AppDataProvider initialData={createDemoData()}><ProviderProbe /></AppDataProvider>);

    fireEvent.click(screen.getByRole("button", { name: "canonical roster" }));

    expect(screen.getByTestId("class-state").textContent).toBe("new-class-id:1:1");
    expect(screen.getByTestId("record-state").textContent).toBe("0::");
  });
});
