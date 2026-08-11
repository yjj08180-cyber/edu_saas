import type { Metadata } from "next";
import { StudentsView } from "@/components/students/students-view";

export const metadata: Metadata = { title: "학생" };
export default function StudentsPage() { return <StudentsView />; }
