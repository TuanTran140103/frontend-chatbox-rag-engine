"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Users,
  Mail,
  BadgeCheck,
  ArrowLeft,
  Plus,
  Trash2,
  Search,
  Loader2,
  Check,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { userService } from "@/lib/services/user";
import type { UserSearchResult, OrgNode } from "@/lib/types/admin";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function OrgDetailClient({ ouId }: { ouId: string }) {
  const queryClient = useQueryClient();
  const [deleteTarget, setDeleteTarget] = useState<{
    userId: string;
    userName: string;
  } | null>(null);
  const [removeError, setRemoveError] = useState("");

  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [assignQuery, setAssignQuery] = useState("");
  const [assignResults, setAssignResults] = useState<UserSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [assignRole, setAssignRole] = useState<"Staff" | "Manager">("Staff");
  const [assignPrimary, setAssignPrimary] = useState(false);
  const [assignManagerId, setAssignManagerId] = useState("");
  const [assignError, setAssignError] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(null);
  const abortRef = useRef<AbortController>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!assignQuery.trim()) {
      setAssignResults([]);
      setSearchError("");
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsSearching(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await adminService.searchUsers(assignQuery.trim(), controller.signal);
        if (!controller.signal.aborted) {
          setAssignResults(res.items);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== "AbortError" && !controller.signal.aborted) {
          setAssignResults([]);
          setSearchError(getApiErrorMessage(err));
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [assignQuery]);

  const { data: org, isPending: orgPending, isError: orgError } = useQuery({
    queryKey: ["admin", "org", ouId],
    queryFn: () => adminService.getOrgById(ouId),
  });

  const { data: users, isPending: usersPending, isError: usersError, refetch: refetchUsers } = useQuery({
    queryKey: ["admin", "org", ouId, "users"],
    queryFn: () => adminService.getUsersInOU(ouId),
  });

  const { data: orgManagers } = useQuery({
    queryKey: ["user", "org-managers", ouId],
    queryFn: () => userService.getManagersInOU(ouId),
    enabled: isAssignOpen,
  });

  const { data: orgTree } = useQuery({
    queryKey: ["admin", "org-tree"],
    queryFn: adminService.getOrgTree,
  });

  const flatOrgTree = (nodes: OrgNode[]): { id: string; name: string }[] => {
    const result: { id: string; name: string }[] = [];
    const walk = (list: OrgNode[]) => {
      for (const n of list) {
        result.push({ id: n.id, name: n.name });
        if (n.children) walk(n.children);
      }
    };
    walk(nodes);
    return result;
  };

  const [moveTarget, setMoveTarget] = useState<{
    userId: string;
    userName: string;
    currentRole: "Staff" | "Manager";
    isPrimary: boolean;
  } | null>(null);
  const [moveTargetOU, setMoveTargetOU] = useState("");
  const [moveRole, setMoveRole] = useState<"Staff" | "Manager">("Staff");
  const [movePrimary, setMovePrimary] = useState(false);
  const [moveManagerId, setMoveManagerId] = useState("");
  const [movePending, setMovePending] = useState(false);
  const [moveError, setMoveError] = useState("");

  const { data: moveTargetManagers } = useQuery({
    queryKey: ["user", "org-managers", moveTargetOU],
    queryFn: () => userService.getManagersInOU(moveTargetOU),
    enabled: !!moveTargetOU && !!moveTarget,
  });

  const handleMoveUser = async () => {
    if (!moveTarget || !moveTargetOU) return;
    setMoveError("");
    setMovePending(true);
    try {
      await adminService.assignUserToOU(moveTarget.userId, {
        ouId: moveTargetOU,
        role: moveRole,
        isPrimary: movePrimary,
        managerId: moveManagerId && moveManagerId !== "_none" ? moveManagerId : null,
      });
      await adminService.removeUserFromOU(moveTarget.userId, ouId);
      queryClient.invalidateQueries({ queryKey: ["admin", "org", ouId, "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "org", ouId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "org-tree"] });
      queryClient.invalidateQueries({ queryKey: ["user", "org-managers", ouId] });
      queryClient.invalidateQueries({ queryKey: ["user", "org-managers", moveTargetOU] });
      setMoveTarget(null);
      setMoveTargetOU("");
      setMoveManagerId("");
    } catch (err: unknown) {
      setMoveError(getApiErrorMessage(err));
    } finally {
      setMovePending(false);
    }
  };

  const handleAssignUser = async () => {
    if (!selectedUser) return;
    setAssignError("");
    try {
      await adminService.assignUserToOU(selectedUser.userId, {
        ouId,
        role: assignRole,
        isPrimary: assignPrimary,
        managerId: assignManagerId && assignManagerId !== "_none" ? assignManagerId : null,
      });
      queryClient.invalidateQueries({ queryKey: ["admin", "org", ouId, "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "org", ouId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "org-tree"] });
      queryClient.invalidateQueries({ queryKey: ["user", "org-managers", ouId] });
      setIsAssignOpen(false);
      setAssignQuery("");
      setAssignResults([]);
      setSelectedUser(null);
      setAssignRole("Staff");
      setAssignPrimary(false);
    } catch (err: unknown) {
      setAssignError(getApiErrorMessage(err));
    }
  };

  const handleRemoveUser = async () => {
    if (!deleteTarget) return;
    setRemoveError("");
    try {
      await adminService.removeUserFromOU(deleteTarget.userId, ouId);
      queryClient.invalidateQueries({ queryKey: ["admin", "org", ouId, "users"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "org", ouId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "org-tree"] });
      queryClient.invalidateQueries({ queryKey: ["user", "org-managers", ouId] });
    } catch (err: unknown) {
      setRemoveError(getApiErrorMessage(err));
      return;
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="rounded-lg h-8 w-8">
          <Link href="/admin/org">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          {orgPending ? (
            <Skeleton className="h-6 w-48" />
          ) : orgError ? (
            <h1 className="text-lg text-destructive">Failed to load organization</h1>
          ) : (
            <>
              <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                <Building2 className="size-5 text-primary" />
                {org?.name}
              </h1>
              {org?.code && (
                <p className="text-xs text-muted-foreground">{org.code}</p>
              )}
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="rounded-xl border border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-9 rounded-lg bg-chart-1/10 flex items-center justify-center">
              <Users className="size-4 text-chart-1" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Users</p>
              <div className="text-xl font-bold">{org?.totalUsers ?? <Skeleton className="h-6 w-12" />}</div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-9 rounded-lg bg-chart-2/10 flex items-center justify-center">
              <Building2 className="size-4 text-chart-2" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Datasets</p>
              <div className="text-xl font-bold">{org?.totalDatasets ?? <Skeleton className="h-6 w-12" />}</div>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border border-border">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-9 rounded-lg bg-chart-4/10 flex items-center justify-center">
              <BadgeCheck className="size-4 text-chart-4" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Level</p>
              <div className="text-xl font-bold">{org?.level ?? <Skeleton className="h-6 w-12" />}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-xl border border-border">
        <CardHeader className="px-5 pt-5 pb-0 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Users className="size-4 text-muted-foreground" />
            Members
          </CardTitle>
          <Button
            size="sm"
            className="gap-1.5 rounded-lg h-8 text-xs"
            onClick={() => setIsAssignOpen(true)}
          >
            <Plus className="size-3.5" />
            Assign User
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border">
                <TableHead className="h-10 px-5 text-[10px] font-semibold uppercase text-muted-foreground">
                  Name
                </TableHead>
                <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                  Email
                </TableHead>
                <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                  Role
                </TableHead>
                <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                  Manager
                </TableHead>
                <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                  Primary
                </TableHead>
                <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground text-right pr-5">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersPending ? (
                Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i} className="border-b border-border">
                        <TableCell className="px-5 py-3"><Skeleton className="h-4 w-32" /></TableCell>
                        <TableCell className="py-3"><Skeleton className="h-4 w-40" /></TableCell>
                        <TableCell className="py-3"><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                        <TableCell className="py-3"><Skeleton className="h-4 w-24" /></TableCell>
                        <TableCell className="py-3"><Skeleton className="h-4 w-12" /></TableCell>
                        <TableCell className="py-3 pr-5 text-right"><Skeleton className="h-8 w-8 ml-auto rounded-lg" /></TableCell>
                      </TableRow>
                ))
              ) : usersError ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-5 py-8 text-center">
                    <p className="text-sm text-destructive mb-2">Failed to load members</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => refetchUsers()}
                      className="rounded-lg"
                    >
                      Retry
                    </Button>
                  </TableCell>
                </TableRow>
              ) : users && users.length > 0 ? (
                users.map((u) => (
                  <TableRow key={u.userId} className="border-b border-border">
                    <TableCell className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                          {u.userName.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm font-medium">{u.userName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Mail className="size-3" />
                        {u.email}
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <Badge
                        variant="secondary"
                        className={`rounded-full text-[10px] font-semibold px-2.5 py-0.5 ${
                          u.role === "Manager"
                            ? "bg-chart-4/10 text-chart-4"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {u.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 text-sm text-muted-foreground">
                      {u.managerName || "—"}
                    </TableCell>
                    <TableCell className="py-3">
                      {u.isPrimary ? (
                        <BadgeCheck className="size-4 text-chart-3" />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="py-3 pr-5 text-right">
                      <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 rounded-lg text-muted-foreground hover:text-primary"
                        onClick={() => {
                          setMoveTarget({
                            userId: u.userId,
                            userName: u.userName,
                            currentRole: u.role,
                            isPrimary: u.isPrimary,
                          });
                          setMoveTargetOU("");
                          setMoveRole(u.role);
                          setMovePrimary(u.isPrimary);
                        }}
                      >
                        <ArrowRight className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                        onClick={() =>
                          setDeleteTarget({ userId: u.userId, userName: u.userName })
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="px-5 py-8 text-center text-sm text-muted-foreground">
                    No members in this organizational unit.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Assign User Dialog */}
      <Dialog open={isAssignOpen} onOpenChange={(open) => {
        if (!open) {
          setAssignQuery("");
          setAssignResults([]);
          setSelectedUser(null);
          setAssignRole("Staff");
          setAssignPrimary(false);
          setAssignManagerId("");
          setAssignError("");
        }
        setIsAssignOpen(open);
      }}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Assign User</DialogTitle>
            <DialogDescription className="text-sm">
              Search and assign a user to this organizational unit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Search User</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  placeholder="Type email to search..."
                  className="rounded-lg h-9 pl-10 pr-9"
                  value={assignQuery}
                  onChange={(e) => {
                    setAssignQuery(e.target.value);
                    setSelectedUser(null);
                  }}
                  autoFocus
                />
                {isSearching && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground animate-spin" />
                )}
              </div>

              {assignQuery && !selectedUser && (
                <div className="border border-border rounded-lg max-h-48 overflow-y-auto mt-1">
                  {searchError ? (
                    <div className="px-3 py-3 text-center text-xs text-destructive">{searchError}</div>
                  ) : assignResults.length > 0 ? (
                    assignResults.map((u) => (
                      <button
                        key={u.userId}
                        type="button"
                        className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-muted transition-colors text-sm border-b border-border last:border-0"
                        onClick={() => setSelectedUser(u)}
                      >
                        <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                          {u.userName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium truncate">{u.userName}</div>
                          <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                        </div>
                      </button>
                    ))
                  ) : (
                    !isSearching && (
                      <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                        No users found
                      </div>
                    )
                  )}
                </div>
              )}

              {selectedUser && (
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20 mt-1">
                  <Check className="size-4 text-primary shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-medium">{selectedUser.userName}</span>
                    <span className="text-xs text-muted-foreground ml-2">{selectedUser.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUser(null);
                      setAssignQuery("");
                    }}
                    className="size-5 flex items-center justify-center rounded text-muted-foreground hover:text-foreground"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              )}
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
                  {orgManagers?.map((m) => (
                    <SelectItem key={m.userId} value={m.userId}>
                      {m.userName} ({m.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={assignPrimary}
                onChange={(e) => setAssignPrimary(e.target.checked)}
                className="rounded border-border"
              />
              Set as primary position
            </label>
          </div>
          <DialogFooter className="gap-2 mt-2 flex-col sm:flex-col">
            {assignError && (
              <p className="text-xs text-destructive text-center w-full">{assignError}</p>
            )}
            <div className="flex gap-2 justify-end w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAssignOpen(false)}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleAssignUser}
              disabled={!selectedUser}
              className="rounded-lg"
            >
              Assign
            </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Remove Member</DialogTitle>
            <DialogDescription className="text-sm">
              Remove <span className="font-medium text-foreground">{deleteTarget?.userName}</span> from this organizational unit?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-2 flex-col sm:flex-col">
            {removeError && (
              <p className="text-xs text-destructive text-center w-full">{removeError}</p>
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
              onClick={handleRemoveUser}
              className="rounded-lg"
            >
              Remove
            </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Move User Dialog */}
      <Dialog
        open={!!moveTarget}
        onOpenChange={(open) => !open && setMoveTarget(null)}
      >
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Move User</DialogTitle>
            <DialogDescription className="text-sm">
              Move <span className="font-medium text-foreground">{moveTarget?.userName}</span> to another organizational unit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Target OU</label>
              <Select value={moveTargetOU} onValueChange={setMoveTargetOU}>
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Select OU..." />
                </SelectTrigger>
                <SelectContent>
                  {orgTree ? flatOrgTree(orgTree).filter(o => o.id !== ouId).map((ou) => (
                    <SelectItem key={ou.id} value={ou.id}>
                      {ou.name}
                    </SelectItem>
                  )) : (
                    <SelectItem value="_none" disabled>No OUs available</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Role</label>
              <Select
                value={moveRole}
                onValueChange={(v: "Staff" | "Manager") => setMoveRole(v)}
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
              <Select value={moveManagerId} onValueChange={setMoveManagerId}>
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Select a manager..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">None</SelectItem>
                  {moveTargetManagers?.map((m) => (
                    <SelectItem key={m.userId} value={m.userId}>
                      {m.userName} ({m.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={movePrimary}
                onChange={(e) => setMovePrimary(e.target.checked)}
                className="rounded border-border"
              />
              Set as primary position
            </label>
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
              onClick={handleMoveUser}
              disabled={!moveTargetOU || movePending}
              className="rounded-lg"
            >
              {movePending ? "Moving..." : "Move"}
            </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
