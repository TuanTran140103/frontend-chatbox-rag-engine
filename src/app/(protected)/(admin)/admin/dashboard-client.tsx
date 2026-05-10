"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Database,
  FileText,
  HardDrive,
  Building2,
  Users,
  RotateCw,
  ChevronRight,
  ChevronDown,
  FolderTree,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminService } from "@/lib/services/admin";
import type { StorageTreeNode } from "@/lib/types/admin";

function getMaxBytes(nodes: StorageTreeNode[]): number {
  let max = 0;
  for (const n of nodes) {
    if (n.totalStorageBytes > max) max = n.totalStorageBytes;
    const childMax = getMaxBytes(n.children);
    if (childMax > max) max = childMax;
  }
  return max;
}

function StorageTreeNode({
  node,
  depth = 0,
  maxBytes,
}: {
  node: StorageTreeNode;
  depth?: number;
  maxBytes: number;
}) {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = node.children && node.children.length > 0;
  const pct = maxBytes > 0 ? (node.totalStorageBytes / maxBytes) * 100 : 0;

  return (
    <div>
      <div
        className="flex items-center gap-2 px-3 py-2 hover:bg-muted transition-colors group"
        style={{ paddingLeft: `${12 + depth * 20}px` }}
      >
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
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

        <Building2 className="size-4 text-primary shrink-0" />

        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium truncate block">
            {node.name}
            {node.code && (
              <span className="text-[10px] text-muted-foreground ml-1">
                ({node.code})
              </span>
            )}
          </span>
        </div>

        <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden shrink-0">
          <div
            className="h-full bg-primary rounded-full"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex items-center gap-3 text-[10px] text-muted-foreground shrink-0 w-40 justify-end">
          <span className="font-medium text-foreground w-16 text-right">
            {node.storageDisplay}
          </span>
          <span className="flex items-center gap-1 w-14 justify-end">
            <FileText className="size-3" />
            {node.totalDocuments}
          </span>
          <span className="flex items-center gap-1 w-14 justify-end">
            <Database className="size-3" />
            {node.totalDatasets}
          </span>
        </div>
      </div>

      {expanded && hasChildren && (
        <div>
          {node.children.map((child) => (
            <StorageTreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              maxBytes={maxBytes}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardClient() {
  const { data: summary, isPending: summaryPending } = useQuery({
    queryKey: ["admin", "summary"],
    queryFn: adminService.getSystemSummary,
  });

  const { data: storageTree, isPending: treePending } = useQuery({
    queryKey: ["admin", "storage-tree"],
    queryFn: adminService.getStorageTree,
  });

  const { mutate: recalculate, isPending: recalcPending } = useMutation({
    mutationFn: adminService.recalculateStats,
  });

  const stats = summary
    ? [
        { label: "Datasets", value: summary.totalDatasets, icon: Database, color: "text-chart-1", bg: "bg-chart-1/10" },
        { label: "Documents", value: summary.totalDocuments, icon: FileText, color: "text-chart-2", bg: "bg-chart-2/10" },
        { label: "Storage", value: summary.totalStorageDisplay, icon: HardDrive, color: "text-chart-3", bg: "bg-chart-3/10" },
        { label: "Org Units", value: summary.totalOUs, icon: Building2, color: "text-chart-4", bg: "bg-chart-4/10" },
        { label: "Users", value: summary.totalUsers, icon: Users, color: "text-chart-5", bg: "bg-chart-5/10" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            System-wide statistics and management overview.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 rounded-lg"
          disabled={recalcPending}
          onClick={() => recalculate()}
        >
          <RotateCw className={`size-3.5 ${recalcPending ? "animate-spin" : ""}`} />
          Recalculate
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {summaryPending
          ? Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="rounded-xl border border-border">
                <CardContent className="p-4 flex flex-col gap-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))
          : stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <Card key={stat.label} className="rounded-xl border border-border">
                  <CardContent className="p-4 flex flex-col gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`size-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                        <Icon className={`size-4 ${stat.color}`} />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">{stat.label}</span>
                    </div>
                    <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
                  </CardContent>
                </Card>
              );
            })}
      </div>

      {/* Storage Tree */}
      <Card className="rounded-xl border border-border">
        <CardHeader className="px-5 pt-5 pb-0">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FolderTree className="size-4 text-muted-foreground" />
            Storage Hierarchy
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {treePending ? (
            <div className="px-5 py-4 space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-9 w-full rounded-lg" />
              ))}
            </div>
          ) : (storageTree ?? []).length > 0 ? (
            <div className="py-2">
              {(storageTree ?? []).map((node) => (
                <StorageTreeNode
                  key={node.id}
                  node={node}
                  maxBytes={getMaxBytes(storageTree ?? [])}
                />
              ))}
            </div>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-muted-foreground">
              No storage data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
