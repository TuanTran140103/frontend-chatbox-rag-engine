"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutGrid,
  Database,
  Bell,
  Search,
  Building2,
  Users,
  ChevronRight,
  ChevronDown,
  RotateCw,
  BadgeCheck,
  ShieldCheck,
  Lock,
  FolderOpen,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { UserProfile } from "@/components/auth/user-profile";
import { OcrModelSelector } from "@/components/ocr-model-selector";
import { userService } from "@/lib/services/user";
import type { UserOrgNode } from "@/lib/types/user";

function OrgTreeNode({ node, depth = 0 }: { node: UserOrgNode; depth?: number }) {
  const [expanded, setExpanded] = useState(depth < 1);
  const hasChildren = node.children && node.children.length > 0;
  const router = useRouter();
  const isDisabled = !node.isMember;

  const handleClick = () => {
    if (!isDisabled) {
      router.push(`/datasets?ouId=${node.id}`);
    }
  };

  return (
    <div>
      <div
        onClick={handleClick}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors group ${
          isDisabled
            ? "opacity-40 cursor-not-allowed"
            : "hover:bg-muted cursor-pointer"
        }`}
        style={{ paddingLeft: `${12 + depth * 20}px` }}
        title={isDisabled ? "You are not a member of this unit" : "View datasets"}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(!expanded);
          }}
          className="size-5 flex items-center justify-center shrink-0 text-muted-foreground hover:text-foreground"
        >
          {hasChildren ? (
            expanded ? (
              <ChevronDown className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )
          ) : (
            <span className="size-3.5" />
          )}
        </button>

        {isDisabled ? (
          <Lock className="size-4 text-muted-foreground shrink-0" />
        ) : node.isManager ? (
          <ShieldCheck className="size-4 text-primary shrink-0" />
        ) : (
          <Building2 className="size-4 text-primary shrink-0" />
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium truncate ${isDisabled ? "text-muted-foreground" : ""}`}>
              {node.name}
            </span>
            {node.isMember && !node.isManager && (
              <span title="Member">
                <BadgeCheck className="size-3.5 text-chart-3 shrink-0" />
              </span>
            )}
            {node.isManager && (
              <span title="Manager">
                <ShieldCheck className="size-3.5 text-primary shrink-0" />
              </span>
            )}
          </div>
          {node.code && (
            <span className="text-[10px] text-muted-foreground">{node.code}</span>
          )}
        </div>

        {!isDisabled && (
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground shrink-0">
            <span className="flex items-center gap-1">
              <Users className="size-3" />
              {node.totalUsers}
            </span>
            <span className="flex items-center gap-1">
              <FolderOpen className="size-3" />
              {node.totalDatasets}
            </span>
          </div>
        )}

        {!isDisabled && (
          <div className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="size-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-primary">
              <FolderOpen className="size-3.5" />
            </span>
          </div>
        )}
      </div>

      {expanded && hasChildren && (
        <div>
          {node.children.map((child) => (
            <OrgTreeNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { data: orgTree, isPending, refetch } = useQuery({
    queryKey: ["user", "org-tree"],
    queryFn: userService.getMyOrgTree,
  });

  return (
    <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
      <aside className="w-64 bg-surface-container-lowest border-r border-border z-20 flex flex-col py-6 px-4">
        <div className="flex items-center mb-8 px-2">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-lg font-bold tracking-tight">Cognitive</h1>
            <p className="text-[9px] font-bold tracking-[0.2em] text-primary uppercase">
                Datasets
              </p>
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 px-3 h-10 rounded-lg bg-primary/10 text-primary font-semibold text-sm"
          >
            <LayoutGrid className="size-4 shrink-0" />
            Dashboard
          </Link>
          <Link
            href="/datasets/intelligence"
            className="flex items-center gap-3 px-3 h-10 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground font-medium text-sm transition-colors"
          >
            <Database className="size-4 shrink-0" />
            Datasets
          </Link>
          <Link
            href="/trash"
            className="flex items-center gap-3 px-3 h-10 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground font-medium text-sm transition-colors"
          >
            <Trash2 className="size-4 shrink-0" />
            Trash
          </Link>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-background">
          <div className="flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="pl-10 bg-muted border-none rounded-lg h-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 ml-6">
            <Button variant="ghost" size="icon" className="rounded-lg h-9 w-9 text-muted-foreground">
              <Bell className="size-4" />
            </Button>
            <div className="h-5 w-px bg-border mx-1" />
            <Button className="bg-primary hover:bg-primary/90 text-white rounded-lg px-5 h-9 text-xs font-semibold">
              New Analysis
            </Button>
            <OcrModelSelector />
            <UserProfile showName={false} />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h2 className="text-2xl font-bold tracking-tight">My Organization Units</h2>
                <p className="text-sm text-muted-foreground">
                  Browse organizational units. Click a unit you belong to view its datasets.
                </p>
              </div>
              <button
                type="button"
                onClick={() => refetch()}
                className="size-9 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <RotateCw className="size-4" />
              </button>
            </div>

            <Card className="bg-card border border-border rounded-xl">
              <CardContent className="p-0">
                {isPending ? (
                  <div className="p-4 space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full rounded-lg" />
                    ))}
                  </div>
                ) : orgTree && orgTree.length > 0 ? (
                  <div className="py-2">
                    {orgTree.map((node) => (
                      <OrgTreeNode key={node.id} node={node} />
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-sm text-muted-foreground">
                    No organizational units found.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
