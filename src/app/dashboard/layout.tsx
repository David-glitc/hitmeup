import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireUser();
  if (!session) redirect("/login");

  return (
    <DashboardShell variant="user" userEmail={session.email} breadcrumb="Dashboard">
      {children}
    </DashboardShell>
  );
}
