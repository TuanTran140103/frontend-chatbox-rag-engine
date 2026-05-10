"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Shield,
  Search,
  X,
} from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminService } from "@/lib/services/admin";

const PAGE_SIZE = 50;

export default function AdminUsersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const [history, setHistory] = useState<
    Array<{ cursorCreatedAt?: string; cursorId?: string }>
  >([]);
  const [currentCursor, setCurrentCursor] = useState<{
    cursorCreatedAt?: string;
    cursorId?: string;
  }>({});

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const isSearchMode = debouncedQuery.length > 0;

  const { data, isPending } = useQuery({
    queryKey: isSearchMode
      ? ["admin", "users", "search", debouncedQuery]
      : [
          "admin",
          "users",
          currentCursor.cursorCreatedAt ?? "first",
          currentCursor.cursorId ?? "first",
        ],
    queryFn: () =>
      isSearchMode
        ? adminService.searchUsers(debouncedQuery)
        : adminService.listUsers(
            PAGE_SIZE,
            currentCursor.cursorCreatedAt,
            currentCursor.cursorId
          ),
  });

  const handleNext = () => {
    if (isSearchMode || !data) return;
    const pageData = data as { hasMore?: boolean; nextCursorCreatedAt?: string; nextCursorId?: string };
    if (!pageData.hasMore || !pageData.nextCursorCreatedAt || !pageData.nextCursorId) return;
    setHistory((prev) => [...prev, currentCursor]);
    setCurrentCursor({
      cursorCreatedAt: pageData.nextCursorCreatedAt,
      cursorId: pageData.nextCursorId,
    });
  };

  const handlePrevious = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCurrentCursor(prev);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setDebouncedQuery("");
    setHistory([]);
    setCurrentCursor({});
  };

  const users = data?.items ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage all users across the system.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-9 rounded-lg h-9"
          />
          {searchQuery && (
            <button
              onClick={clearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      <Card className="rounded-xl border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border">
              <TableHead className="h-10 px-5 text-[10px] font-semibold uppercase text-muted-foreground">
                User
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Username
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Status
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Organization Units
              </TableHead>
              <TableHead className="h-10 pr-5 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="border-b border-border">
                  <TableCell className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="size-8 rounded-full" />
                      <Skeleton className="h-4 w-48" />
                    </div>
                  </TableCell>
                  <TableCell className="py-3">
                    <Skeleton className="h-4 w-28" />
                  </TableCell>
                  <TableCell className="py-3">
                    <Skeleton className="h-5 w-20" />
                  </TableCell>
                  <TableCell className="py-3">
                    <Skeleton className="h-4 w-40" />
                  </TableCell>
                  <TableCell className="py-3 pr-5 text-right">
                    <Skeleton className="h-8 w-8 ml-auto rounded-lg" />
                  </TableCell>
                </TableRow>
              ))
            ) : users.length > 0 ? (
              users.map((user) => (
                <TableRow
                  key={user.userId}
                  className="border-b border-border hover:bg-muted/50 transition-colors"
                >
                  <TableCell className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="size-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <Users className="size-4 text-muted-foreground" />
                      </div>
                      <span className="text-sm font-medium">{user.email}</span>
                    </div>
                  </TableCell>
                  <TableCell className="py-3 text-sm text-muted-foreground">
                    {user.userName}
                  </TableCell>
                  <TableCell className="py-3">
                    {user.emailConfirmed ? (
                      <Badge
                        variant="outline"
                        className="rounded-full text-[10px] font-medium border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      >
                        <ShieldCheck className="size-3 mr-1" />
                        Verified
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="rounded-full text-[10px] font-medium border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                      >
                        <Shield className="size-3 mr-1" />
                        Unverified
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="py-3">
                    <div className="flex flex-wrap gap-1">
                      {user.organizationUnitNames &&
                      user.organizationUnitNames.length > 0 ? (
                        user.organizationUnitNames.map((ou) => (
                          <Badge
                            key={ou}
                            variant="secondary"
                            className="rounded-full text-[10px] font-medium"
                          >
                            {ou}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          —
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="py-3 pr-5 text-right">
                    <Link
                      href={`/admin/users/${user.userId}/positions`}
                      className="inline-flex items-center justify-center size-7 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
                    >
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="px-5 py-8 text-center text-sm text-muted-foreground"
                >
                  {isSearchMode
                    ? "No users match your search."
                    : "No users found."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {data
            ? isSearchMode
              ? `${users.length} result${users.length !== 1 ? "s" : ""}`
              : `Showing ${users.length} user${users.length !== 1 ? "s" : ""}`
            : ""}
        </div>
        {!isSearchMode && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1 rounded-lg"
              onClick={handlePrevious}
              disabled={history.length === 0 || isPending}
            >
              <ChevronLeft className="size-4" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1 rounded-lg"
              onClick={handleNext}
              disabled={isPending || !(data as { hasMore?: boolean }).hasMore}
            >
              Next
              <ChevronRight className="size-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
