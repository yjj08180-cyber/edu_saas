import type { Metadata } from "next";
import { MobileRecordPage } from "@/components/mobile/mobile-record-page";

export const metadata: Metadata = { title: "빠른 기록" };
export default function MobileRecordRoute() { return <MobileRecordPage />; }
