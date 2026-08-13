import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AppDataProvider } from "@/components/providers/app-data-provider";
import { StudentsView } from "@/components/students/students-view";
import { createDemoData } from "@/lib/mock-data";

const { commitRosterMock } = vi.hoisted(() => ({ commitRosterMock: vi.fn() }));

vi.mock("@/app/actions", () => ({ commitRoster: commitRosterMock }));

beforeEach(() => commitRosterMock.mockReset());
afterEach(cleanup);

describe("학생 연속 등록", () => {
  it("활성 학급이 없으면 학급과 여러 학생을 모아 한 번에 등록한다", async () => {
    const initialData = createDemoData();
    initialData.workspace = {
      ...initialData.workspace,
      activeClassId: undefined,
      grade: 0,
      className: "",
    };
    initialData.students = [];
    initialData.records = [];
    initialData.reviewRecords = [];
    initialData.reviewCount = 0;
    initialData.tasks = [];

    commitRosterMock.mockResolvedValue({
      ok: true,
      data: {
        imported: 2,
        classId: "new-class",
        academicYear: initialData.workspace.academicYear,
        grade: 1,
        className: "2",
        students: [
          { id: "student-a", enrollmentId: "enrollment-a", number: 1, name: "윤땡땡", grade: 1, className: "2", tags: [], active: true },
          { id: "student-b", enrollmentId: "enrollment-b", number: 2, name: "김하늘", grade: 1, className: "2", tags: [], active: true },
        ],
      },
    });

    render(<AppDataProvider initialData={initialData}><StudentsView /></AppDataProvider>);

    fireEvent.click(screen.getByRole("button", { name: "학생 추가" }));
    expect(screen.getByRole("dialog").contains(screen.getByLabelText("학년"))).toBe(true);
    fireEvent.change(screen.getByLabelText("반"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("추가할 학생 성명"), { target: { value: "윤땡땡" } });
    fireEvent.click(screen.getByRole("button", { name: "목록에 추가" }));

    expect((screen.getByLabelText("추가할 학생 번호") as HTMLInputElement).value).toBe("2");
    fireEvent.change(screen.getByLabelText("추가할 학생 성명"), { target: { value: "김하늘" } });
    fireEvent.click(screen.getByRole("button", { name: "목록에 추가" }));

    fireEvent.change(screen.getByLabelText("추가할 학생 성명"), { target: { value: "삭제 예정" } });
    fireEvent.click(screen.getByRole("button", { name: "목록에 추가" }));
    expect((screen.getByLabelText("추가할 학생 번호") as HTMLInputElement).value).toBe("4");
    fireEvent.click(screen.getByRole("button", { name: "삭제 예정 대기 목록에서 삭제" }));
    expect((screen.getByLabelText("추가할 학생 번호") as HTMLInputElement).value).toBe("3");

    fireEvent.click(screen.getByRole("button", { name: "2명 최종 등록" }));

    await waitFor(() => expect(commitRosterMock).toHaveBeenCalledTimes(1));
    expect(commitRosterMock).toHaveBeenCalledWith(expect.objectContaining({
      rows: [
        expect.objectContaining({ grade: 1, className: "2", number: 1, name: "윤땡땡" }),
        expect.objectContaining({ grade: 1, className: "2", number: 2, name: "김하늘" }),
      ],
    }));
    expect(await screen.findByText("2명의 학생을 등록했습니다.")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /1학년 2반.*2명/ })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("현재 명렬에서 사용 중인 번호는 대기 목록에 넣지 않는다", () => {
    render(<AppDataProvider initialData={createDemoData()}><StudentsView /></AppDataProvider>);

    fireEvent.click(screen.getByRole("button", { name: "학생 추가" }));
    fireEvent.change(screen.getByLabelText("추가할 학생 번호"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("추가할 학생 성명"), { target: { value: "중복 학생" } });
    fireEvent.click(screen.getByRole("button", { name: "목록에 추가" }));

    expect(screen.getByRole("alert").textContent).toContain("현재 명렬에서 사용 중인 번호입니다.");
    expect(screen.getByText("아직 추가된 학생이 없습니다")).toBeTruthy();
    expect(commitRosterMock).not.toHaveBeenCalled();
  });
});
