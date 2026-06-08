import { Sidebar } from "./sidebar";

interface DashboardShellProps {
  children: React.ReactNode;
  variant?: "user" | "admin";
  userEmail?: string;
  title?: string;
  breadcrumb?: string;
}

export function DashboardShell({
  children,
  variant = "user",
  userEmail,
  title,
  breadcrumb,
}: DashboardShellProps) {
  return (
    <div className="flex min-h-screen bg-[#141414]">
      <Sidebar variant={variant} userEmail={userEmail} />
      <main className="flex-1 overflow-auto">
        <header className="border-b border-zinc-800 px-8 py-6">
          {breadcrumb && (
            <p className="text-xs text-zinc-500 mb-1">{breadcrumb}</p>
          )}
          {title && <h1 className="text-2xl font-semibold text-white">{title}</h1>}
        </header>
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
