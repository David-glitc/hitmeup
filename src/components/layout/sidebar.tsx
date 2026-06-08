"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, FolderKanban, Rocket, Globe, BarChart3,
  Settings, LogOut, Shield, CreditCard, Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
}

const userNav: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
  { href: "/dashboard/deployments", label: "Deployments", icon: Rocket },
  { href: "/dashboard/domain", label: "Domain", icon: Globe },
  { href: "/dashboard/usage", label: "Usage", icon: BarChart3 },
];

const adminNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: Shield },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/storage", label: "Storage", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

interface SidebarProps {
  variant?: "user" | "admin";
  userEmail?: string;
}

export function Sidebar({ variant = "user", userEmail }: SidebarProps) {
  const pathname = usePathname();
  const nav = variant === "admin" ? adminNav : userNav;

  return (
    <aside className="flex h-screen w-60 flex-col border-r border-zinc-800 bg-black">
      <div className="border-b border-zinc-800 p-5">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500 text-sm font-bold text-black">
            H
          </div>
          <div>
            <p className="text-sm font-semibold text-white">hitmeup</p>
            <p className="text-xs text-zinc-500 truncate max-w-[140px]">
              {userEmail ?? "Dashboard"}
            </p>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {nav.map((item) => {
          const active = pathname === item.href || (item.href !== "/dashboard" && item.href !== "/admin" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-zinc-900 text-green-400"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {variant === "user" && (
        <div className="mx-3 mb-3 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <p className="text-xs font-medium text-zinc-300">Upgrade storage</p>
          <p className="mt-1 text-xs text-zinc-500">Get 50MB with a $5 USDC account</p>
          <Button asChild size="sm" className="mt-3 w-full">
            <Link href="/signup">Get account</Link>
          </Button>
        </div>
      )}

      <div className="border-t border-zinc-800 p-3 space-y-1">
        <Link
          href="/dashboard/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
        >
          <Settings className="h-4 w-4" />
          Settings
        </Link>
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </form>
      </div>
    </aside>
  );
}
