"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Database,
  FileText,
  HardDrive,
  Search,
  ArrowRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { adminService } from "@/lib/services/admin";

export default function AdminDatasetsPage() {
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data, isPending } = useQuery({
    queryKey: ["admin", "datasets", page],
    queryFn: () => adminService.getDatasets(page, pageSize),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Datasets</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage all datasets across the system.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input placeholder="Search datasets..." className="pl-10 rounded-lg h-9" />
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
                Owner
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                OU
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground text-center">
                Items
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground text-center">
                Docs
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Storage
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Created
              </TableHead>
              <TableHead className="h-10 pr-5 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="border-b border-border">
                  <TableCell className="px-5 py-3"><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell className="py-3 text-center"><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
                  <TableCell className="py-3 text-center"><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell className="py-3 pr-5 text-right"><Skeleton className="h-8 w-8 ml-auto rounded-lg" /></TableCell>
                </TableRow>
              ))
            ) : data && data.items.length > 0 ? (
              data.items.map((ds) => (
                <TableRow key={ds.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <TableCell className="px-5 py-3">
                    <Link
                      href={`/admin/datasets/${ds.id}`}
                      className="flex items-center gap-2.5 text-sm font-medium hover:text-primary transition-colors"
                    >
                      <Database className="size-4 text-primary shrink-0" />
                      {ds.name}
                    </Link>
                  </TableCell>
                  <TableCell className="py-3 text-sm">{ds.ownerName}</TableCell>
                  <TableCell className="py-3">
                    {ds.ouName ? (
                      <Badge variant="secondary" className="rounded-full text-[10px] font-medium">
                        {ds.ouName}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="py-3 text-center text-sm">{ds.itemCount}</TableCell>
                  <TableCell className="py-3 text-center text-sm">{ds.documentCount}</TableCell>
                  <TableCell className="py-3 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <HardDrive className="size-3" />
                      {ds.storageDisplay}
                    </div>
                  </TableCell>
                  <TableCell className="py-3 text-xs text-muted-foreground">
                    {new Date(ds.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="py-3 pr-5 text-right">
                    <Link
                      href={`/admin/datasets/${ds.id}`}
                      className="inline-flex items-center justify-center size-7 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted transition-colors"
                    >
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={8} className="px-5 py-8 text-center text-sm text-muted-foreground">
                  No datasets found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {data && data.totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                onClick={() => setPage(Math.max(1, page - 1))}
                className={page <= 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
              />
            </PaginationItem>
            {Array.from({ length: data.totalPages }, (_, i) => i + 1).map((p) => (
              <PaginationItem key={p}>
                <PaginationLink
                  onClick={() => setPage(p)}
                  isActive={p === page}
                  className="cursor-pointer"
                >
                  {p}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                onClick={() => setPage(Math.min(data.totalPages, page + 1))}
                className={
                  page >= data.totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}
