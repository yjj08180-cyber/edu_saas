import { addCalendarDays, nowSeoulIso, todaySeoul } from "@/lib/domain/date";
import type { AppData, Student } from "@/lib/domain/types";

const names = [
  "강다은", "고윤서", "김민준", "김서아", "김지호", "남도현", "노은채", "문태양", "박건우", "박민서",
  "박서연", "박준영", "배소윤", "서지우", "손예준", "신유나", "안세하", "오시우", "이도윤", "이서준",
  "이준호", "임서현", "장민혁", "전소민", "정하늘", "조아라", "최지우", "하윤재", "한소율", "홍지안",
];

const studentTags: Record<number, string[]> = {
  3: ["진로상담"], 8: ["서류"], 11: ["수행평가", "진로상담"], 19: ["성적처리"],
  20: ["생활"], 25: ["서류"], 27: ["학부모"], 29: ["진로상담"],
};

export function createDemoStudents(): Student[] {
  return names.map((name, index) => ({
    id: `student-${index + 1}`,
    enrollmentId: `enrollment-${index + 1}`,
    number: index + 1,
    name,
    grade: 3,
    className: "2",
    tags: studentTags[index + 1] ?? [],
    active: true,
  }));
}

export function createDemoData(): AppData {
  const students = createDemoStudents();
  const today = todaySeoul();
  const now = nowSeoulIso();
  const data: Omit<AppData, "reviewRecords" | "reviewCount"> = {
    workspace: {
      id: "demo-workspace",
      activeClassId: "demo-class",
      teacherName: "김지현",
      email: "jihyun.kim@school.kr",
      academicYear: Number(today.slice(0, 4)),
      grade: 3,
      className: "2",
      demo: true,
    },
    students,
    pseudonymMode: false,
    recordsHasMore: false,
    records: [
      { id: "record-1", classId: "demo-class", studentIds: ["student-20"], category: "생활", rawText: "이서준 지각 3회째. 다음 주 상담 필요해 보임", summary: "지각 3회로 다음 주 상담 필요", occurredAt: now, createdAt: now, reviewStatus: "확인 필요", source: "빠른 기록", tags: ["생활"], suggestion: { recordId: "record-1", studentIds: ["student-20"], category: "생활", summary: "지각 3회로 다음 주 상담 필요", tags: ["생활"], task: { needed: true, title: "이서준 지각 상담", dueDate: addCalendarDays(today, 2), importance: "높음" }, confidence: 0.88, provider: "rules" } },
      { id: "record-2", classId: "demo-class", studentIds: ["student-11"], category: "과제·평가", rawText: "수행평가 자료 안 가져옴. 금요일까지 재제출 안내함", summary: "수행평가 자료 금요일까지 재제출", occurredAt: now, createdAt: now, reviewStatus: "확정", source: "빠른 기록", tags: ["수행평가"], taskId: "task-5" },
      { id: "record-3", classId: "demo-class", studentIds: ["student-3"], category: "상담", rawText: "진로 상담 — 컴퓨터공학 관심. 학부모 통화 필요", summary: "컴퓨터공학 진로 상담 후 보호자 통화 필요", occurredAt: now, createdAt: now, reviewStatus: "확정", source: "상세 기록", tags: ["진로상담"], taskId: "task-2" },
      { id: "record-4", classId: "demo-class", studentIds: ["student-27"], category: "학부모", rawText: "교육비 지원 서류 안내. 회신 대기", summary: "교육비 지원 서류 회신 대기", occurredAt: now, createdAt: now, reviewStatus: "확정", source: "상세 기록", tags: ["학부모", "서류"], taskId: "task-4" },
      { id: "record-5", classId: "demo-class", studentIds: ["student-11"], category: "진로", rawText: "간호학과 목표. 봉사시간 관리 조언", summary: "간호학과 진학 목표와 봉사시간 관리 상담", occurredAt: now, createdAt: now, reviewStatus: "확정", source: "상세 기록", tags: ["진로상담"] },
    ],
    tasks: [
      { id: "task-1", classId: "demo-class", title: "성적 이의신청 처리 확인", scope: "학생", studentIds: ["student-19"], category: "학사", dueDate: addCalendarDays(today, -1), status: "할 일", importance: "높음", statusChangedAt: now, createdAt: now },
      { id: "task-2", classId: "demo-class", title: "김민준 학부모 상담 전화", scope: "학생", studentIds: ["student-3"], category: "상담", dueDate: today, status: "할 일", importance: "높음", statusChangedAt: now, createdAt: now, sourceRecordId: "record-3" },
      { id: "task-3", classId: "demo-class", title: "지각 상담 진행", scope: "학생", studentIds: ["student-20"], category: "생활", dueDate: addCalendarDays(today, 5), status: "진행 중", importance: "보통", statusChangedAt: now, createdAt: now, sourceRecordId: "record-1" },
      { id: "task-4", classId: "demo-class", title: "교육비 지원 서류 회신 확인", scope: "학생", studentIds: ["student-27"], category: "학부모", dueDate: addCalendarDays(today, 1), status: "보호자 대기", importance: "보통", statusChangedAt: addCalendarDays(today, -3), createdAt: now, sourceRecordId: "record-4" },
      { id: "task-5", classId: "demo-class", title: "수행평가 재제출 확인", scope: "학생", studentIds: ["student-11"], category: "과제·평가", dueDate: addCalendarDays(today, 2), status: "할 일", importance: "보통", statusChangedAt: now, createdAt: now, sourceRecordId: "record-2" },
      { id: "task-6", classId: "demo-class", title: "가정통신문 회신 취합", scope: "학급 전체", studentIds: [], category: "서류", dueDate: today, status: "진행 중", importance: "보통", statusChangedAt: now, createdAt: now, checklist: students.map((student, index) => ({ studentId: student.id, done: index < 12 })) },
      { id: "task-7", title: "모의고사 감독 배정표 제출", scope: "부서", studentIds: [], category: "교무", dueDate: addCalendarDays(today, 1), status: "할 일", importance: "높음", statusChangedAt: now, createdAt: now },
    ],
  };
  const reviewRecords = data.records.filter((record) => record.reviewStatus !== "확정");
  return { ...data, reviewRecords, reviewCount: reviewRecords.length };
}
