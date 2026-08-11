import type { Metadata } from "next";
import { TodayDashboard } from "@/components/dashboard/today-dashboard";

export const metadata: Metadata = { title: "오늘의 업무" };

export default function TodayPage() { return <TodayDashboard />; }
