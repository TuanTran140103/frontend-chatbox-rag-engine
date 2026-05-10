"use client";

import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Share2,
  User,
  Building2,
  Shield,
  Clock,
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
import { adminService } from "@/lib/services/admin";

const PERMISSION_LABELS: Record<number, { label: string; color: string }> = {
  0: { label: "None", color: "bg-muted text-muted-foreground" },
  1: { label: "Read", color: "bg-chart-2/10 text-chart-2" },
  2: { label: "Update", color: "bg-chart-4/10 text-chart-4" },
  3: { label: "Collaborate", color: "bg-chart-3/10 text-chart-3" },
  4: { label: "Delete", color: "bg-chart-1/10 text-chart-1" },
  8: { label: "Share", color: "bg-chart-5/10 text-chart-5" },
  15: { label: "Full Control", color: "bg-destructive/10 text-destructive" },
};

export default function DatasetSharesPage({
  params,
}: {
  params: Promise<{ datasetId: string }>;
}) {
  const { datasetId } = use(params);

  const { data: shares, isPending } = useQuery({
    queryKey: ["admin", "dataset-shares", datasetId],
    queryFn: () => adminService.getDatasetShares(datasetId),
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="rounded-lg h-8 w-8">
          <Link href={`/admin/datasets/${datasetId}`}>
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dataset Shares</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage access permissions for this dataset.
          </p>
        </div>
      </div>

      <Card className="rounded-xl border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border">
              <TableHead className="h-10 px-5 text-[10px] font-semibold uppercase text-muted-foreground">
                Shared To
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Type
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Permission
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground">
                Granted By
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground text-right pr-5">
                Date
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i} className="border-b border-border">
                  <TableCell className="px-5 py-3"><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell className="py-3 pr-5 text-right"><Skeleton className="h-4 w-24 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : shares && shares.length > 0 ? (
              shares.map((s) => {
                const perm = PERMISSION_LABELS[s.permissionMask] || {
                  label: s.permissionDisplay,
                  color: "bg-muted text-muted-foreground",
                };
                return (
                  <TableRow key={s.id} className="border-b border-border">
                    <TableCell className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        {s.shareToUserId ? (
                          <User className="size-4 text-muted-foreground shrink-0" />
                        ) : (
                          <Building2 className="size-4 text-muted-foreground shrink-0" />
                        )}
                        <span className="text-sm font-medium">
                          {s.shareToUserName || s.shareToOUName || "Unknown"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3">
                      <Badge
                        variant="secondary"
                        className="rounded-full text-[10px] font-medium"
                      >
                        {s.shareToUserId ? "User" : "Org Unit"}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3">
                      <Badge
                        variant="secondary"
                        className={`rounded-full text-[10px] font-semibold px-2.5 py-0.5 ${perm.color}`}
                      >
                        <Shield className="size-2.5 mr-1 inline" />
                        {perm.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 text-sm text-muted-foreground">
                      {s.grantorName}
                    </TableCell>
                    <TableCell className="py-3 pr-5 text-right text-xs text-muted-foreground">
                      <div className="flex items-center justify-end gap-1.5">
                        <Clock className="size-3" />
                        {new Date(s.grantedAt).toLocaleDateString()}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="px-5 py-8 text-center text-sm text-muted-foreground">
                  No shares found for this dataset.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
