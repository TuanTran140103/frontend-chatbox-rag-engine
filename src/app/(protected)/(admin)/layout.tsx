"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Database,
  Users,
  FileJson,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  Trash2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { UserProfile } from "@/components/auth/user-profile";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/org", label: "Organization", icon: Building2 },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/datasets", label: "Datasets", icon: Database },
  { href: "/admin/templates", label: "Templates", icon: FileJson },
  { href: "/admin/trash", label: "Trash", icon: Trash2 },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("admin-sidebar-collapsed");
    if (saved === "true") {
      setIsCollapsed(true);
    }
  }, []);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("admin-sidebar-collapsed", String(next));
      return next;
    });
  };

  return (
    <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
      <aside
        className={cn(
          "border-r border-border z-20 flex flex-col shrink-0 transition-all duration-200",
          isCollapsed ? "w-16" : "w-60"
        )}
      >
        <div
          className={cn(
            "flex items-center border-b border-border shrink-0 transition-all duration-200",
            isCollapsed ? "h-14 justify-center px-0" : "h-14 px-4"
          )}
        >
          {isCollapsed ? (
            <div className="size-7 rounded-md bg-primary flex items-center justify-center">
              <span className="text-white text-xs font-bold">A</span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-md bg-primary flex items-center justify-center">
                <span className="text-white text-xs font-bold">A</span>
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold leading-tight">Admin</span>
                <span className="text-[9px] text-muted-foreground uppercase tracking-wider font-semibold">
                  Management
                </span>
              </div>
            </div>
          )}
        </div>

        <nav className="flex-1 flex flex-col gap-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center rounded-lg text-sm font-medium transition-colors",
                  isCollapsed ? "justify-center h-10 w-10 mx-auto" : "gap-3 px-3 h-9",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className="size-4 shrink-0" />
                {!isCollapsed && item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border flex flex-col gap-1">
          <button
            onClick={toggleSidebar}
            className={cn(
              "flex items-center rounded-lg text-sm font-medium transition-colors text-muted-foreground hover:bg-muted hover:text-foreground",
              isCollapsed ? "justify-center h-10 w-10 mx-auto" : "gap-3 px-3 h-9 w-full"
            )}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="size-4 shrink-0" />
            ) : (
              <PanelLeftClose className="size-4 shrink-0" />
            )}
            {!isCollapsed && "Collapse"}
          </button>

          {!isCollapsed && (
            <Link
              href="/dashboard"
              className="flex items-center gap-3 px-3 h-9 rounded-lg text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <ChevronRight className="size-3.5 shrink-0" />
              Back to User
            </Link>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 flex items-center justify-between px-6 border-b border-border bg-background shrink-0">
          <div className="flex-1 max-w-sm relative">
            <Input
              placeholder="Search admin..."
              className="bg-muted border-none rounded-lg h-9 text-sm pl-4"
            />
          </div>

          <div className="flex items-center gap-2">
            <UserProfile showName={false} />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
