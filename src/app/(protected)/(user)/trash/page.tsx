"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  LayoutGrid,
  Database,
  Trash2,
  RotateCw,
  Building2,
  Folder,
  FileText,
  Search,
  ChevronLeft,
  Menu,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { UserProfile } from "@/components/auth/user-profile";
import { OcrModelSelector } from "@/components/ocr-model-selector";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
} from "@/components/ui/breadcrumb";
import { cn } from "@/lib/utils";
import { adminService, getApiErrorMessage } from "@/lib/services/admin";
import type { TrashItemDto, TrashItemType } from "@/lib/types/admin";

const typeConfig: Record<TrashItemType, { icon: typeof Building2; label: string }> = {
  OrganizationUnit: { icon: Building2, label: "OU" },
  Dataset: { icon: Database, label: "Dataset" },
  Folder: { icon: Folder, label: "Folder" },
  Document: { icon: FileText, label: "Document" },
};

function TrashTypeBadge({ type }: { type: TrashItemType }) {
  const config = typeConfig[type];
  const Icon = config.icon;
  return (
    <Badge variant="secondary" className="rounded-full text-[10px] font-medium gap-1">
      <Icon className="size-3" />
      {config.label}
    </Badge>
  );
}

export default function UserTrashPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<TrashItemDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrashItemDto | null>(null);

  const { data, isPending } = useQuery({
    queryKey: ["user", "trash"],
    queryFn: adminService.getTrashItems,
  });

  const restoreMutation = useMutation({
    mutationFn: ({ type, id }: { type: string; id: string }) =>
      adminService.restoreTrashItem(type, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", "trash"] });
      setRestoreTarget(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ type, id }: { type: string; id: string }) =>
      adminService.permanentlyDeleteTrashItem(type, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", "trash"] });
      setDeleteTarget(null);
    },
  });

  const filtered = data
    ? data.filter(
        (item) =>
          !search ||
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.type.toLowerCase().includes(search.toLowerCase())
      )
    : [];

  return (
    <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
      <aside
        className={cn(
          "bg-surface-container-lowest border-r border-border z-20 flex flex-col py-6 transition-all duration-300",
          isSidebarCollapsed ? "w-20 px-3" : "w-64 px-4"
        )}
      >
        <div
          className={cn(
            "flex items-center mb-8 px-2",
            isSidebarCollapsed ? "justify-center" : "justify-between"
          )}
        >
          {!isSidebarCollapsed && (
            <div className="flex flex-col gap-0.5">
              <h1 className="text-lg font-bold tracking-tight">Cognitive</h1>
              <p className="text-[9px] font-bold tracking-[0.2em] text-primary uppercase">
                Trash
              </p>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="rounded-lg h-8 w-8 text-muted-foreground hover:bg-muted"
          >
            {isSidebarCollapsed ? <Menu className="size-4" /> : <ChevronLeft className="size-4" />}
          </Button>
        </div>

        <nav className="flex flex-col gap-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <LayoutGrid className="size-4 shrink-0" />
            {!isSidebarCollapsed && <span>Dashboard</span>}
          </Link>
          <Link
            href="/datasets"
            className="flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <Database className="size-4 shrink-0" />
            {!isSidebarCollapsed && <span>Datasets</span>}
          </Link>
          <Link
            href="/trash"
            className="flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-medium bg-primary/10 text-primary transition-colors"
          >
            <Trash2 className="size-4 shrink-0" />
            {!isSidebarCollapsed && <span>Trash</span>}
          </Link>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-background shrink-0">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild className="font-semibold text-sm">
                  <Link href="/trash">Trash</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex-1 max-w-md relative mx-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search trash..."
              className="pl-10 bg-muted border-none rounded-lg h-9 text-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <OcrModelSelector />
            <UserProfile showName={false} />
          </div>
        </header>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-6">
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">Trash</h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Restore or permanently delete items you have access to.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {isPending ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i} className="bg-card border border-border rounded-xl">
                      <CardContent className="p-5">
                        <Skeleton className="size-10 rounded-lg mb-4" />
                        <Skeleton className="h-5 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-full mb-3" />
                        <div className="flex gap-2">
                          <Skeleton className="h-8 w-20 rounded-lg" />
                          <Skeleton className="h-8 w-20 rounded-lg" />
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : filtered.length > 0 ? (
                  filtered.map((item) => {
                    const Icon = typeConfig[item.type].icon;
                    return (
                      <Card
                        key={`${item.type}-${item.id}`}
                        className="bg-card border border-border rounded-xl group"
                      >
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between mb-4">
                            <div className="size-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                              <Icon className="size-5 text-destructive" />
                            </div>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="gap-1.5 rounded-lg h-7 text-xs text-emerald-600 hover:text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => setRestoreTarget(item)}
                                disabled={restoreMutation.isPending}
                              >
                                <RotateCw className="size-3" />
                                Restore
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="gap-1.5 rounded-lg h-7 text-xs text-destructive hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => setDeleteTarget(item)}
                              >
                                <Trash2 className="size-3" />
                                Delete
                              </Button>
                            </div>
                          </div>
                          <h3 className="font-semibold text-sm mb-1 text-destructive">{item.name}</h3>
                          <div className="flex items-center gap-2 mb-2">
                            <TrashTypeBadge type={item.type} />
                          </div>
                          {item.parentInfo && (
                            <p className="text-xs text-muted-foreground mb-1">
                              Original: {item.parentInfo}
                            </p>
                          )}
                          <p className="text-[10px] text-muted-foreground">
                            Deleted: {new Date(item.deletedAt).toLocaleString()}
                          </p>
                        </CardContent>
                      </Card>
                    );
                  })
                ) : (
                  <div className="col-span-full flex items-center justify-center py-16 text-sm text-muted-foreground">
                    {search ? "No items match your search." : "Trash is empty."}
                  </div>
                )}
              </div>
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Restore Confirm Dialog */}
      <Dialog open={!!restoreTarget} onOpenChange={(open) => { if (!open) setRestoreTarget(null); }}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Restore Item</DialogTitle>
            <DialogDescription className="text-sm pt-1">
              Are you sure you want to restore{" "}
              <span className="font-medium text-foreground">&ldquo;{restoreTarget?.name}&rdquo;</span>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => setRestoreTarget(null)} className="rounded-lg">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() =>
                restoreTarget &&
                restoreMutation.mutate({ type: restoreTarget.type, id: restoreTarget.id })
              }
              disabled={restoreMutation.isPending}
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {restoreMutation.isPending ? "Restoring..." : "Restore"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Permanent Delete Confirm Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Permanently Delete</DialogTitle>
            <DialogDescription className="text-sm pt-1 flex items-start gap-2">
              <AlertTriangle className="size-4 text-destructive shrink-0 mt-0.5" />
              <span>
                Are you sure you want to permanently delete{" "}
                <span className="font-medium text-foreground">&ldquo;{deleteTarget?.name}&rdquo;</span>?
                This action cannot be undone.
              </span>
            </DialogDescription>
          </DialogHeader>
          {deleteMutation.error && (
            <p className="text-xs text-destructive text-center">{getApiErrorMessage(deleteMutation.error)}</p>
          )}
          <DialogFooter className="gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)} className="rounded-lg">
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() =>
                deleteTarget &&
                deleteMutation.mutate({ type: deleteTarget.type, id: deleteTarget.id })
              }
              disabled={deleteMutation.isPending}
              className="rounded-lg"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Forever"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
