"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  ChevronRight,
  ChevronDown,
  Users,
  Database,
  Search,
  Plus,
  Pencil,
  Trash2,
  RotateCw,
  UserX,
  ArrowRight,
  Mail,
  Move,
  UserPlus,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useOrgTree,
  useCreateOrg,
  useUpdateOrg,
  useDeleteOrg,
  useMoveOrg,
  flattenOrgTree,
  isDescendant,
} from "@/hooks/use-org-tree";
import { adminService, getApiErrorMessage } from "@/lib/services/admin";
import { userService } from "@/lib/services/user";
import type { OrgNode, UserDto, AssignUserRequest } from "@/lib/types/admin";

function OrgTreeNode({
  node,
  depth = 0,
  searchQuery,
  onEdit,
  onDelete,
  onMove,
}: {
  node: OrgNode;
  depth?: number;
  searchQuery: string;
  onEdit: (node: OrgNode) => void;
  onDelete: (node: OrgNode) => void;
  onMove: (node: OrgNode) => void;
}) {
  const [expanded, setExpanded] = useState(depth < 1);
  const hasChildren = node.children && node.children.length > 0;

  const matches =
    !searchQuery ||
    node.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (node.code ?? "").toLowerCase().includes(searchQuery.toLowerCase());

  const childMatches =
    searchQuery &&
    node.children?.some(
      (c) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.code ?? "").toLowerCase().includes(searchQuery.toLowerCase())
    );

  const show = matches || childMatches;

  if (!show && searchQuery) return null;

  return (
    <div>
      <Link
        href={`/admin/org/${node.id}`}
        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors group"
        style={{ paddingLeft: `${12 + depth * 20}px` }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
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

        <Building2 className="size-4 text-primary shrink-0" />

        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium truncate block">{node.name}</span>
          {node.code && (
            <span className="text-[10px] text-muted-foreground">{node.code}</span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[10px] text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="flex items-center gap-1">
            <Users className="size-3" />
            {node.totalUsers}
          </span>
          <span className="flex items-center gap-1">
            <Database className="size-3" />
            {node.totalDatasets}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onEdit(node);
            }}
            className="size-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <Pencil className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onMove(node);
            }}
            className="size-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <Move className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onDelete(node);
            }}
            className="size-7 flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </Link>

      {expanded && hasChildren && (
        <div>
          {node.children.map((child) => (
            <OrgTreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              searchQuery={searchQuery}
              onEdit={onEdit}
              onDelete={onDelete}
              onMove={onMove}
            />
          ))}
        </div>
      )}
    </div>
  );
}

async function fetchAllUsers(): Promise<UserDto[]> {
  const all: UserDto[] = [];
  let cursorCreatedAt: string | undefined;
  let cursorId: string | undefined;

  for (let i = 0; i < 5; i++) {
    const res = await adminService.listUsers(50, cursorCreatedAt, cursorId);
    all.push(...res.items);
    if (!res.hasMore || !res.nextCursorCreatedAt || !res.nextCursorId) break;
    cursorCreatedAt = res.nextCursorCreatedAt;
    cursorId = res.nextCursorId;
  }

  return all;
}

export default function OrgTreeClient() {
  const { data: orgTree, isPending, refetch } = useOrgTree();
  const createOrg = useCreateOrg();
  const updateOrg = useUpdateOrg();
  const deleteOrg = useDeleteOrg();
  const moveOrg = useMoveOrg();

  const [searchQuery, setSearchQuery] = useState("");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createCode, setCreateCode] = useState("");
  const [createParentId, setCreateParentId] = useState<string | null>(null);

  const [editTarget, setEditTarget] = useState<OrgNode | null>(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<OrgNode | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [deleteTimer, setDeleteTimer] = useState(10);

  const [moveTarget, setMoveTarget] = useState<OrgNode | null>(null);
  const [moveParentId, setMoveParentId] = useState<string | null>(null);
  const [moveError, setMoveError] = useState("");

  const [assignTarget, setAssignTarget] = useState<UserDto | null>(null);
  const [assignOuId, setAssignOuId] = useState("");
  const [assignRole, setAssignRole] = useState<"Staff" | "Manager">("Staff");
  const [assignPrimary, setAssignPrimary] = useState(false);
  const [assignManagerId, setAssignManagerId] = useState("");
  const [assignError, setAssignError] = useState("");

  const queryClient = useQueryClient();

  const assignMutation = useMutation({
    mutationFn: ({
      userId,
      data,
    }: {
      userId: string;
      data: AssignUserRequest;
    }) => adminService.assignUserToOU(userId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["admin", "org", "unassigned-users"],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin", "org-tree"],
      });
      queryClient.invalidateQueries({
        queryKey: ["user", "org-managers", assignOuId],
      });
      setAssignTarget(null);
      setAssignOuId("");
      setAssignRole("Staff");
      setAssignPrimary(false);
      setAssignManagerId("");
      setAssignError("");
    },
    onError: (err: unknown) => {
      setAssignError(getApiErrorMessage(err));
    },
  });

  const { data: assignManagers } = useQuery({
    queryKey: ["user", "org-managers", assignOuId],
    queryFn: () => userService.getManagersInOU(assignOuId),
    enabled: !!assignOuId && !!assignTarget,
  });

  const handleAssignUser = () => {
    if (!assignTarget || !assignOuId) return;
    setAssignError("");
    assignMutation.mutate({
      userId: assignTarget.userId,
      data: {
        ouId: assignOuId,
        role: assignRole,
        isPrimary: assignPrimary,
        managerId: assignManagerId && assignManagerId !== "_none" ? assignManagerId : null,
      },
    });
  };

  const flatTree = useMemo(() => flattenOrgTree(orgTree ?? []), [orgTree]);

  const { data: allUsers, isPending: allUsersPending } = useQuery({
    queryKey: ["admin", "org", "unassigned-users"],
    queryFn: fetchAllUsers,
    staleTime: 5 * 60 * 1000,
  });

  const orphanUsers = useMemo(() => {
    if (!allUsers) return [];
    return allUsers.filter(
      (u) => !u.organizationUnitNames || u.organizationUnitNames.length === 0
    );
  }, [allUsers]);

  useEffect(() => {
    if (deleteTarget) {
      setDeleteConfirmName("");
      setDeleteTimer(10);
      const interval = setInterval(() => {
        setDeleteTimer((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [deleteTarget]);

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    setDeleteError("");
    deleteOrg.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        setDeleteError("");
        setDeleteConfirmName("");
      },
      onError: (err: unknown) => {
        setDeleteError(getApiErrorMessage(err));
      },
    });
  };

  const handleCreateSubmit = () => {
    if (!createName.trim()) return;
    createOrg.mutate(
      {
        name: createName.trim(),
        code: createCode.trim() || undefined,
        parentId: createParentId,
      },
      {
        onSuccess: () => {
          setIsCreateOpen(false);
          setCreateName("");
          setCreateCode("");
          setCreateParentId(null);
        },
      }
    );
  };

  const handleEditSubmit = () => {
    if (!editTarget || !editName.trim()) return;
    updateOrg.mutate(
      {
        ouId: editTarget.id,
        data: { name: editName.trim(), code: editCode.trim() || undefined },
      },
      {
        onSuccess: () => setEditTarget(null),
      }
    );
  };

  const handleMoveSubmit = () => {
    if (!moveTarget) return;
    setMoveError("");
    moveOrg.mutate(
      { ouId: moveTarget.id, data: { parentId: moveParentId } },
      {
        onSuccess: () => {
          setMoveTarget(null);
          setMoveParentId(null);
          setMoveError("");
        },
        onError: (err: unknown) => {
          setMoveError(getApiErrorMessage(err));
        },
      }
    );
  };

  const nameMatches = deleteTarget
    ? deleteConfirmName.trim() === deleteTarget.name
    : false;

  const moveCandidates = useMemo(() => {
    if (!moveTarget || !orgTree) return [];
    return flatTree.filter((ou) => {
      if (ou.id === moveTarget.id) return false;
      if (isDescendant(orgTree, moveTarget.id, ou.id)) return false;
      return true;
    });
  }, [moveTarget, orgTree, flatTree]);

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Organization Tree</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Browse organizational units and manage personnel.
          </p>
        </div>
        <Button
          size="sm"
          className="gap-1.5 rounded-lg h-8 text-xs"
          onClick={() => setIsCreateOpen(true)}
        >
          <Plus className="size-3.5" />
          Add OU
        </Button>
      </div>

      {/* Unassigned Users Card */}
      <Card className="rounded-xl border border-border">
        <CardHeader className="px-5 pt-5 pb-0 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <UserX className="size-4 text-chart-4" />
            Unassigned Users
            {allUsersPending ? (
              <Skeleton className="h-4 w-6 inline-block" />
            ) : (
              <span className="text-xs text-muted-foreground font-normal">
                ({orphanUsers.length})
              </span>
            )}
          </CardTitle>
          <Link
            href="/admin/users"
            className="text-xs text-primary hover:underline flex items-center gap-1"
          >
            View all users
            <ArrowRight className="size-3" />
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {allUsersPending ? (
            <div className="px-5 py-4 space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full rounded-lg" />
              ))}
            </div>
          ) : orphanUsers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border">
                  <TableHead className="h-9 px-5 text-[10px] font-semibold uppercase text-muted-foreground">
                    Email
                  </TableHead>
                  <TableHead className="h-9 text-[10px] font-semibold uppercase text-muted-foreground">
                    Username
                  </TableHead>
                  <TableHead className="h-9 text-[10px] font-semibold uppercase text-muted-foreground text-right pr-5">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orphanUsers.map((user) => (
                  <TableRow
                    key={user.userId}
                    className="border-b border-border hover:bg-muted/50 transition-colors"
                  >
                    <TableCell className="px-5 py-2.5">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="size-3.5 text-muted-foreground" />
                        {user.email}
                      </div>
                    </TableCell>
                    <TableCell className="py-2.5 text-sm text-muted-foreground">
                      {user.userName}
                    </TableCell>
                    <TableCell className="py-2.5 pr-5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setAssignTarget(user);
                          setAssignOuId("");
                          setAssignRole("Staff");
                          setAssignPrimary(false);
                          setAssignError("");
                        }}
                        className="inline-flex items-center justify-center size-7 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
                        title="Assign to OU"
                      >
                        <UserPlus className="size-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="px-5 py-6 text-center text-sm text-muted-foreground">
              All users are assigned to at least one organizational unit.
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search org unit..."
            className="pl-10 rounded-lg h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="size-9 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <RotateCw className="size-4" />
        </button>
      </div>

      <div className="bg-card border border-border rounded-xl p-2">
        {isPending ? (
          <div className="space-y-2 p-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        ) : orgTree && orgTree.length > 0 ? (
          orgTree.map((node) => (
            <OrgTreeNode
              key={node.id}
              node={node}
              searchQuery={searchQuery}
              onEdit={(n) => {
                setEditTarget(n);
                setEditName(n.name);
                setEditCode(n.code ?? "");
              }}
              onDelete={setDeleteTarget}
              onMove={(n) => {
                setMoveTarget(n);
                setMoveParentId(null);
                setMoveError("");
              }}
            />
          ))
        ) : (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No organizational units found.
          </div>
        )}
      </div>

      {/* Create Org Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Create Org Unit</DialogTitle>
            <DialogDescription className="text-sm">
              Add a new organizational unit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Parent OU</label>
              <Select
                value={createParentId ?? "__root__"}
                onValueChange={(v) => setCreateParentId(v === "__root__" ? null : v)}
              >
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Root (top level)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__root__">Root (top level)</SelectItem>
                  {flatTree.map((ou) => (
                    <SelectItem key={ou.id} value={ou.id}>
                      {ou.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Name</label>
              <Input
                placeholder="e.g. Phòng IT"
                className="rounded-lg h-9"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Code (optional)</label>
              <Input
                placeholder="e.g. IT"
                className="rounded-lg h-9"
                value={createCode}
                onChange={(e) => setCreateCode(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="gap-2 mt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCreateOpen(false)}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateSubmit}
              disabled={!createName.trim() || createOrg.isPending}
              className="rounded-lg"
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Org Dialog */}
      <Dialog
        open={!!editTarget}
        onOpenChange={(open) => !open && setEditTarget(null)}
      >
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Edit Org Unit</DialogTitle>
            <DialogDescription className="text-sm">
              Update the name and code of this organizational unit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Name</label>
              <Input
                className="rounded-lg h-9"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder={editTarget?.name ?? ""}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Code (optional)</label>
              <Input
                className="rounded-lg h-9"
                value={editCode}
                onChange={(e) => setEditCode(e.target.value)}
                placeholder={editTarget?.code ?? ""}
              />
            </div>
          </div>
          <DialogFooter className="gap-2 mt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditTarget(null)}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleEditSubmit}
              disabled={!editName.trim() || updateOrg.isPending}
              className="rounded-lg"
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Move Org Dialog */}
      <Dialog
        open={!!moveTarget}
        onOpenChange={(open) => {
          if (!open) {
            setMoveTarget(null);
            setMoveParentId(null);
            setMoveError("");
          }
        }}
      >
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Move Org Unit</DialogTitle>
            <DialogDescription className="text-sm">
              Move{" "}
              <span className="font-medium text-foreground">{moveTarget?.name}</span>{" "}
              to another parent. All children will be preserved.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">New Parent OU</label>
              <Select
                value={moveParentId ?? "__root__"}
                onValueChange={(v) => setMoveParentId(v === "__root__" ? null : v)}
              >
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Root (top level)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__root__">Root (top level)</SelectItem>
                  {moveCandidates.map((ou) => (
                    <SelectItem key={ou.id} value={ou.id}>
                      {ou.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="gap-2 mt-2 flex-col sm:flex-col">
            {moveError && (
              <p className="text-xs text-destructive text-center w-full">{moveError}</p>
            )}
            <div className="flex gap-2 justify-end w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMoveTarget(null)}
                className="rounded-lg"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleMoveSubmit}
                disabled={moveOrg.isPending}
                className="rounded-lg"
              >
                {moveOrg.isPending ? "Moving..." : "Move"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Org Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
            setDeleteConfirmName("");
            setDeleteError("");
          }
        }}
      >
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base text-destructive">
              Delete Org Unit
            </DialogTitle>
            <DialogDescription className="text-sm">
              You are about to permanently delete{" "}
              <span className="font-medium text-foreground">{deleteTarget?.name}</span>.
              Child units will become root OUs. All members and stats inside this OU will be permanently removed.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Type the OU name to confirm
              </label>
              <Input
                className="rounded-lg h-9"
                value={deleteConfirmName}
                onChange={(e) => setDeleteConfirmName(e.target.value)}
                placeholder={deleteTarget?.name ?? ""}
                autoComplete="off"
              />
              {deleteConfirmName && !nameMatches && (
                <p className="text-[11px] text-destructive">
                  Name does not match.
                </p>
              )}
            </div>

            <div className="rounded-lg bg-destructive/5 border border-destructive/10 p-3">
              <p className="text-xs text-destructive font-medium">
                {deleteTimer > 0
                  ? `Please wait ${deleteTimer}s before you can delete this OU.`
                  : "You may now proceed with deletion."}
              </p>
            </div>
          </div>

          <DialogFooter className="gap-2 mt-2 flex-col sm:flex-col">
            {deleteError && (
              <p className="text-xs text-destructive text-center w-full">
                {deleteError}
              </p>
            )}
            <div className="flex gap-2 justify-end w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg"
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteConfirm}
                disabled={
                  deleteTimer > 0 || !nameMatches || deleteOrg.isPending
                }
                className="rounded-lg"
              >
                {deleteOrg.isPending
                  ? "Deleting..."
                  : deleteTimer > 0
                  ? `Delete (${deleteTimer}s)`
                  : "Delete"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign User to OU Dialog */}
      <Dialog
        open={!!assignTarget}
        onOpenChange={(open) => {
          if (!open) {
            setAssignTarget(null);
            setAssignOuId("");
            setAssignRole("Staff");
            setAssignPrimary(false);
            setAssignError("");
          }
        }}
      >
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Assign User to OU</DialogTitle>
            <DialogDescription className="text-sm">
              Assign{" "}
              <span className="font-medium text-foreground">
                {assignTarget?.userName}
              </span>{" "}
              to an organizational unit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {assignTarget && (
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20">
                <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                  {assignTarget.userName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">
                    {assignTarget.userName}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {assignTarget.email}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Org Unit</label>
              <Select
                value={assignOuId}
                onValueChange={setAssignOuId}
              >
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Select an org unit..." />
                </SelectTrigger>
                <SelectContent>
                  {flatTree.map((ou) => (
                    <SelectItem key={ou.id} value={ou.id}>
                      {ou.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Role</label>
              <Select
                value={assignRole}
                onValueChange={(v: "Staff" | "Manager") => setAssignRole(v)}
              >
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Staff">Staff</SelectItem>
                  <SelectItem value="Manager">Manager</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Manager (optional)</label>
              <Select value={assignManagerId} onValueChange={setAssignManagerId}>
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Select a manager..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">None</SelectItem>
                  {assignManagers?.map((m) => (
                    <SelectItem key={m.userId} value={m.userId}>
                      {m.userName} ({m.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={assignPrimary}
                onCheckedChange={(checked) => setAssignPrimary(!!checked)}
              />
              Set as primary position
            </label>
          </div>
          <DialogFooter className="gap-2 mt-2 flex-col sm:flex-col">
            {assignError && (
              <p className="text-xs text-destructive text-center w-full">
                {assignError}
              </p>
            )}
            <div className="flex gap-2 justify-end w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAssignTarget(null)}
                className="rounded-lg"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleAssignUser}
                disabled={!assignOuId || assignMutation.isPending}
                className="rounded-lg"
              >
                {assignMutation.isPending ? "Assigning..." : "Assign"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
