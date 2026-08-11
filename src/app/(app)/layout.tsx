import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { AppDataProvider } from "@/components/providers/app-data-provider";
import { getCurrentUser } from "@/lib/auth";
import { loadAppData } from "@/lib/data/load-app-data";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const initialData = await loadAppData();
  return (
    <AppDataProvider initialData={initialData}>
      <AppShell workspace={initialData.workspace}>{children}</AppShell>
    </AppDataProvider>
  );
}
