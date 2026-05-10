"use client";

import { use, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Mail,
  BadgeCheck,
  ArrowLeft,
  Plus,
  Trash2,
  UserCircle,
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
import Link from "next/link";
import { adminService, getApiErrorMessage } from "@/lib/services/admin";
import { userService } from "@/lib/services/user";
import type { OrgNode } from "@/lib/types/admin";

export default function UserPositionsPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = use(params);
  const queryClient = useQueryClient();
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedOU, setSelectedOU] = useState("");
  const [selectedRole, setSelectedRole] = useState<"Staff" | "Manager">("Staff");
  const [isPrimary, setIsPrimary] = useState(false);
  const [selectedManagerId, setSelectedManagerId] = useState("");
  const [assignError, setAssignError] = useState("");
  const [removeError, setRemoveError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{
    ouId: string;
    ouName: string;
  } | null>(null);

  const { data: positions, isPending } = useQuery({
    queryKey: ["user", "user-positions", userId],
    queryFn: () => userService.getUserPositions(userId),
  });

  const { data: orgTree } = useQuery({
    queryKey: ["admin", "org-tree"],
    queryFn: adminService.getOrgTree,
  });

  const { data: selectedOUManagers } = useQuery({
    queryKey: ["user", "org-managers", selectedOU],
    queryFn: () => userService.getManagersInOU(selectedOU),
    enabled: !!selectedOU && isAssignOpen,
  });

  const flattenOrgTree = (nodes: OrgNode[]): { id: string; name: string }[] => {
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

  const handleAssign = async () => {
    if (!selectedOU) return;
    setAssignError("");
    try {
      await adminService.assignUserToOU(userId, {
        ouId: selectedOU,
        role: selectedRole,
        isPrimary,
        managerId: selectedManagerId && selectedManagerId !== "_none" ? selectedManagerId : null,
      });
      queryClient.invalidateQueries({ queryKey: ["user", "user-positions", userId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "org-tree"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "org", selectedOU] });
      queryClient.invalidateQueries({ queryKey: ["user", "org-managers", selectedOU] });
      setIsAssignOpen(false);
      setSelectedOU("");
      setSelectedRole("Staff");
      setIsPrimary(false);
      setSelectedManagerId("");
    } catch (err: unknown) {
      setAssignError(getApiErrorMessage(err));
    }
  };

  const handleRemove = async () => {
    if (!deleteTarget) return;
    setRemoveError("");
    try {
      await adminService.removeUserFromOU(userId, deleteTarget.ouId);
      queryClient.invalidateQueries({ queryKey: ["user", "user-positions", userId] });
      queryClient.invalidateQueries({ queryKey: ["admin", "org-tree"] });
      queryClient.invalidateQueries({ queryKey: ["user", "org-managers", deleteTarget.ouId] });
    } catch (err: unknown) {
      setRemoveError(getApiErrorMessage(err));
      return;
    }
    setDeleteTarget(null);
  };

  const userInfo = positions && positions.length > 0 ? positions[0] : null;
  const orgOptions = orgTree ? flattenOrgTree(orgTree) : [];

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="rounded-lg h-8 w-8">
          <Link href="/admin/org">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <UserCircle className="size-5 text-primary" />
            {userInfo?.userName || "User Positions"}
          </h1>
          {userInfo?.email && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Mail className="size-3" />
              {userInfo.email}
            </p>
          )}
        </div>
      </div>

      <Card className="rounded-xl border border-border">
        <CardHeader className="px-5 pt-5 pb-0 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Building2 className="size-4 text-muted-foreground" />
            Positions ({positions?.length ?? 0})
          </CardTitle>
          <Button
            size="sm"
            className="gap-1.5 rounded-lg h-8 text-xs"
            onClick={() => setIsAssignOpen(true)}
          >
            <Plus className="size-3.5" />
            Assign
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-border">
                <TableHead className="h-10 px-5 text-[10px] font-semibold uppercase text-muted-foreground">
                  Org Unit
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
                <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                  Joined
                </TableHead>
                <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground text-right pr-5">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                Array.from({ length: 2 }).map((_, i) => (
                    <TableRow key={i} className="border-b border-border">
                        <TableCell className="px-5 py-3"><Skeleton className="h-4 w-40" /></TableCell>
                        <TableCell className="py-3"><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                        <TableCell className="py-3"><Skeleton className="h-4 w-24" /></TableCell>
                        <TableCell className="py-3"><Skeleton className="h-4 w-12" /></TableCell>
                        <TableCell className="py-3"><Skeleton className="h-4 w-24" /></TableCell>
                        <TableCell className="py-3 pr-5 text-right"><Skeleton className="h-8 w-8 ml-auto rounded-lg" /></TableCell>
                      </TableRow>
                ))
              ) : positions && positions.length > 0 ? (
                positions.map((p) => (
                  <TableRow key={`${p.userId}-${p.ouId}`} className="border-b border-border">
                    <TableCell className="px-5 py-3">
                      <Link
                        href={`/admin/org/${p.ouId}`}
                        className="text-sm font-medium hover:text-primary transition-colors"
                      >
                        {p.ouName}
                      </Link>
                    </TableCell>
                    <TableCell className="py-3">
                      <Badge
                        variant="secondary"
                        className={`rounded-full text-[10px] font-semibold px-2.5 py-0.5 ${
                          p.role === "Manager"
                            ? "bg-chart-4/10 text-chart-4"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {p.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 text-sm text-muted-foreground">
                      {p.managerName || "—"}
                    </TableCell>
                    <TableCell className="py-3">
                      {p.isPrimary ? (
                        <BadgeCheck className="size-4 text-chart-3" />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="py-3 text-sm text-muted-foreground">
                      {new Date(p.joinedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="py-3 pr-5 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 rounded-lg text-muted-foreground hover:text-destructive"
                        onClick={() =>
                          setDeleteTarget({ ouId: p.ouId, ouName: p.ouName })
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="px-5 py-8 text-center text-sm text-muted-foreground">
                    No positions assigned yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isAssignOpen} onOpenChange={(open) => {
        if (!open) setAssignError("");
        setIsAssignOpen(open);
      }}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Assign to OU</DialogTitle>
            <DialogDescription className="text-sm">
              Assign this user to an organizational unit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Org Unit</label>
              <Select value={selectedOU} onValueChange={setSelectedOU}>
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Select OU..." />
                </SelectTrigger>
                <SelectContent>
                  {orgOptions.map((ou) => (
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
                value={selectedRole}
                onValueChange={(v: "Staff" | "Manager") => setSelectedRole(v)}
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
              <Select value={selectedManagerId} onValueChange={setSelectedManagerId}>
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Select a manager..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">None</SelectItem>
                  {selectedOUManagers?.map((m) => (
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
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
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
              onClick={handleAssign}
              disabled={!selectedOU}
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
        onOpenChange={(open) => {
          if (!open) { setRemoveError(""); setDeleteTarget(null); }
        }}
      >
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Remove Position</DialogTitle>
            <DialogDescription className="text-sm">
              Remove user from <span className="font-medium text-foreground">{deleteTarget?.ouName}</span>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-2 flex-col">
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
              onClick={handleRemove}
              className="rounded-lg"
            >
              Remove
            </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
