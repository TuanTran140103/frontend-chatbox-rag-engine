"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Trash2,
  RotateCw,
  Building2,
  Database,
  Folder,
  FileText,
  Search,
  AlertTriangle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

export default function AdminTrashPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [restoreTarget, setRestoreTarget] = useState<TrashItemDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrashItemDto | null>(null);
  const [showEmptyConfirm, setShowEmptyConfirm] = useState(false);

  const { data, isPending } = useQuery({
    queryKey: ["admin", "trash"],
    queryFn: adminService.getTrashItems,
  });

  const restoreMutation = useMutation({
    mutationFn: ({ type, id }: { type: string; id: string }) =>
      adminService.restoreTrashItem(type, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "trash"] });
      setRestoreTarget(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ type, id }: { type: string; id: string }) =>
      adminService.permanentlyDeleteTrashItem(type, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "trash"] });
      setDeleteTarget(null);
    },
  });

  const emptyTrashMutation = useMutation({
    mutationFn: () => adminService.emptyTrash(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "trash"] });
      setShowEmptyConfirm(false);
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
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trash</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Restore or permanently delete items across the system.
          </p>
        </div>
        {data && data.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-lg h-8 text-xs text-destructive hover:text-destructive"
            onClick={() => setShowEmptyConfirm(true)}
            disabled={emptyTrashMutation.isPending}
          >
            <Trash2 className="size-3.5" />
            Empty Trash
          </Button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search trash..."
            className="pl-10 rounded-lg h-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card className="rounded-xl border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border">
              <TableHead className="h-10 px-5 text-[10px] font-semibold uppercase text-muted-foreground">
                Name
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Type
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Original Location
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Deleted At
              </TableHead>
              <TableHead className="h-10 pr-5 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="border-b border-border">
                  <TableCell className="px-5 py-3"><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell className="py-3 pr-5 text-right"><Skeleton className="h-8 w-20 ml-auto rounded-lg" /></TableCell>
                </TableRow>
              ))
            ) : filtered.length > 0 ? (
              filtered.map((item) => (
                <TableRow key={`${item.type}-${item.id}`} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <TableCell className="px-5 py-3">
                    <div className="flex items-center gap-2.5 text-sm font-medium">
                      {(() => {
                        const Icon = typeConfig[item.type].icon;
                        return <Icon className="size-4 text-muted-foreground shrink-0" />;
                      })()}
                      <span className="text-destructive">{item.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-3">
                    <TrashTypeBadge type={item.type} />
                  </TableCell>
                  <TableCell className="py-3 text-sm text-muted-foreground">
                    {item.parentInfo || <span className="text-xs">—</span>}
                  </TableCell>
                  <TableCell className="py-3 text-xs text-muted-foreground">
                    {new Date(item.deletedAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="py-3 pr-5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 rounded-lg h-7 text-xs text-emerald-600 hover:text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                        onClick={() => setRestoreTarget(item)}
                        disabled={restoreMutation.isPending}
                      >
                        <RotateCw className="size-3" />
                        Restore
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 rounded-lg h-7 text-xs text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className="size-3" />
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="px-5 py-8 text-center text-sm text-muted-foreground">
                  {search ? "No items match your search." : "Trash is empty."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Restore Confirm Dialog */}
      <Dialog open={!!restoreTarget} onOpenChange={(open) => { if (!open) setRestoreTarget(null); }}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Restore Item</DialogTitle>
            <DialogDescription className="text-sm pt-1">
              Are you sure you want to restore{" "}
              <span className="font-medium text-foreground">&ldquo;{restoreTarget?.name}&rdquo;</span>?
              All its descendants will automatically reappear.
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
            <DialogDescription className="text-sm pt-1">
              Are you sure you want to permanently delete{" "}
              <span className="font-medium text-foreground">&ldquo;{deleteTarget?.name}&rdquo;</span>?
              This action cannot be undone. All descendants will also be deleted.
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

      {/* Empty Trash Confirm Dialog */}
      <Dialog open={showEmptyConfirm} onOpenChange={setShowEmptyConfirm}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Empty Trash</DialogTitle>
            <DialogDescription className="text-sm pt-1 flex items-start gap-2">
              <AlertTriangle className="size-4 text-destructive shrink-0 mt-0.5" />
              <span>
                Are you sure you want to permanently delete <strong>all items</strong> in the trash?
                This action cannot be undone.
              </span>
            </DialogDescription>
          </DialogHeader>
          {emptyTrashMutation.error && (
            <p className="text-xs text-destructive text-center">{getApiErrorMessage(emptyTrashMutation.error)}</p>
          )}
          <DialogFooter className="gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => setShowEmptyConfirm(false)} className="rounded-lg">
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => emptyTrashMutation.mutate()}
              disabled={emptyTrashMutation.isPending}
              className="rounded-lg"
            >
              {emptyTrashMutation.isPending ? "Emptying..." : "Empty Trash"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
