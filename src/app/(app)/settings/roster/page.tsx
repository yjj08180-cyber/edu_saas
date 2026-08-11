import type { Metadata } from "next";
import { RosterSettings } from "@/components/settings/roster-settings";

export const metadata: Metadata = { title: "설정" };
export default function RosterSettingsPage() { return <RosterSettings />; }
