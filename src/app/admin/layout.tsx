import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAdmin();
  if (!session) redirect("/login");

  return (
    <DashboardShell variant="admin" userEmail={session.email} breadcrumb="Master Admin">
      {children}
    </DashboardShell>
  );
}
