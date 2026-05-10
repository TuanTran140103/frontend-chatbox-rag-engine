"use client";

import { CheckCircle2, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { DocumentLogEntry } from "@/lib/types/document";

export const statusBadge: Record<string, string> = {
  Successed: "bg-chart-3/10 text-chart-3",
  ProcessingOcr: "bg-chart-4/10 text-chart-4",
  ProcessingGenQa: "bg-chart-5/10 text-chart-5",
  Failed: "bg-destructive/10 text-destructive",
  Uploaded: "bg-muted text-muted-foreground",
  Canceled: "bg-muted text-muted-foreground",
  Succeeded: "bg-chart-3/10 text-chart-3",
  Processing: "bg-chart-4/10 text-chart-4",
  Pending: "bg-muted text-muted-foreground",
};

export function getStatusStyle(status: string) {
  return statusBadge[status] ?? "bg-muted text-muted-foreground";
}

export function getRowBg(status: string): string {
  if (status === "Succeeded" || status === "Successed") return "bg-chart-3/[0.10]";
  if (status === "Failed") return "bg-destructive/[0.10]";
  if (status === "Processing" || status === "ProcessingOcr" || status === "ProcessingGenQa") return "bg-chart-4/[0.10]";
  if (status === "Canceled" || status === "Pending") return "bg-muted/40";
  return "";
}

export function getDotColor(status: string): string {
  if (
    status === "Succeeded" ||
    status === "Successed"
  )
    return "bg-chart-3";
  if (status === "Failed") return "bg-destructive";
  if (
    status === "Processing" ||
    status === "ProcessingOcr" ||
    status === "ProcessingGenQa"
  )
    return "bg-chart-4";
  if (status === "Canceled") return "bg-muted-foreground";
  return "bg-foreground/20";
}

export function LogTable({
  logs,
  isPending,
}: {
  logs?: DocumentLogEntry[];
  isPending: boolean;
}) {
  if (isPending) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }
  if (!logs || logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Activity className="size-10 text-muted-foreground mb-3 opacity-30" />
        <p className="text-sm text-muted-foreground">No logs available</p>
      </div>
    );
  }
  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow className="border-b border-border">
            <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground pl-5 py-3">
              Time
            </TableHead>
            <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground py-3">
              Message
            </TableHead>
            <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground py-3">
              Status
            </TableHead>
            <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground py-3">
              Stage
            </TableHead>
            <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground py-3 pr-5 text-right">
              Duration
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log, idx) => (
            <TableRow key={idx} className={cn("border-b border-border", getRowBg(log.status))}>
              <TableCell className="pl-5 py-3 text-xs text-muted-foreground">
                {log.timestamp}
              </TableCell>
              <TableCell className="py-3 text-xs">{log.message}</TableCell>
              <TableCell className="py-3">
                <Badge
                  variant="secondary"
                  className={cn(
                    "rounded-md text-[9px] font-semibold px-2 py-0.5",
                    getStatusStyle(log.status)
                  )}
                >
                  {log.status === "Succeeded" && (
                    <CheckCircle2 className="size-2.5 mr-0.5 inline" />
                  )}
                  {log.status}
                </Badge>
              </TableCell>
              <TableCell className="py-3 text-xs text-muted-foreground">
                {log.stage}
              </TableCell>
              <TableCell className="py-3 pr-5 text-right text-xs text-muted-foreground">
                {log.processingTime ? `${log.processingTime}s` : "\u2014"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
