"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Folder,
  FileText,
  HardDrive,
  ArrowLeft,
  ChevronRight,
  Share2,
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
import { Skeleton } from "@/components/ui/skeleton";
import { adminService } from "@/lib/services/admin";

export default function AdminDatasetDetailPage({
  params,
}: {
  params: Promise<{ datasetId: string }>;
}) {
  const { datasetId } = use(params);
  const [parentId, setParentId] = useState<string | null>(null);
  const [path, setPath] = useState<{ id: string | null; name: string }[]>([
    { id: null, name: "Root" },
  ]);

  const { data: items, isPending } = useQuery({
    queryKey: ["admin", "dataset-items", datasetId, parentId],
    queryFn: () => adminService.getDatasetItems(datasetId, parentId),
  });

  const navigateTo = (id: string | null, name: string) => {
    setParentId(id);
    setPath((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx >= 0) return prev.slice(0, idx + 1);
      return [...prev, { id, name }];
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild className="rounded-lg h-8 w-8">
          <Link href="/admin/datasets">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dataset Items</h1>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
            <span>Datasets</span>
            {path.map((p, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <ChevronRight className="size-3" />
                <button
                  onClick={() => navigateTo(p.id, p.name)}
                  className={`hover:text-foreground transition-colors ${
                    i === path.length - 1 ? "font-medium text-foreground" : ""
                  }`}
                >
                  {p.name}
                </button>
              </span>
            ))}
          </div>
        </div>
        <div className="ml-auto">
          <Button variant="outline" size="sm" asChild className="rounded-lg gap-1.5">
            <Link href={`/admin/datasets/${datasetId}/shares`}>
              <Share2 className="size-3.5" />
              Shares
            </Link>
          </Button>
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
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground text-center">
                Children
              </TableHead>
              <TableHead className="h-10 text-[10px] font-semibold uppercase text-muted-foreground text-right pr-5">
                Size
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i} className="border-b border-border">
                  <TableCell className="px-5 py-3"><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell className="py-3"><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                  <TableCell className="py-3 text-center"><Skeleton className="h-4 w-8 mx-auto" /></TableCell>
                  <TableCell className="py-3 pr-5 text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : items && items.length > 0 ? (
              items.map((item) => (
                <TableRow key={item.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <TableCell className="px-5 py-3">
                    {item.itemType === "Folder" && item.hasChildren ? (
                      <button
                        onClick={() => navigateTo(item.id, item.name)}
                        className="flex items-center gap-2.5 text-sm font-medium hover:text-primary transition-colors"
                      >
                        <Folder className="size-4 text-chart-4 shrink-0" />
                        {item.name}
                      </button>
                    ) : (
                      <div className="flex items-center gap-2.5 text-sm">
                        <FileText className="size-4 text-muted-foreground shrink-0" />
                        {item.name}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="py-3 text-xs text-muted-foreground">
                    {item.itemType}
                  </TableCell>
                  <TableCell className="py-3 text-center text-sm text-muted-foreground">
                    {item.childCount > 0 ? item.childCount : "—"}
                  </TableCell>
                  <TableCell className="py-3 pr-5 text-right text-sm text-muted-foreground">
                    <div className="flex items-center justify-end gap-1.5">
                      <HardDrive className="size-3" />
                      {item.sizeDisplay || "—"}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="px-5 py-8 text-center text-sm text-muted-foreground">
                  No items in this location.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
