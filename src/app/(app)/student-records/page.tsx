import type { Metadata } from "next";
import { StudentRecordDrafts } from "@/components/student-records/student-record-drafts";

export const metadata: Metadata = { title: "세특 초안" };

export default function StudentRecordsPage() {
  return <StudentRecordDrafts />;
}
