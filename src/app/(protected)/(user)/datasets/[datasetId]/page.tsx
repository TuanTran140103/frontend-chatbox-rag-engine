"use client";

import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDocumentSSE } from "@/hooks/use-document-sse";
import {
  LayoutGrid,
  Database,
  ChevronLeft,
  Folder,
  Trash2,
  Bell,
  Search,
  ChevronDown,
  X,
  CheckCircle2,
  FileCode2,
  FileText,
  Sparkles,
  Eye,
  Pencil,
  MoreVertical,
  RotateCw,
  Ban,
  FolderPlus,
  Upload,
  Loader2,
  PanelLeftClose,
  PanelLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { UserProfile } from "@/components/auth/user-profile";
import { OcrModelSelector } from "@/components/ocr-model-selector";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { userService } from "@/lib/services/user";
import { documentService } from "@/lib/services/documents";
import { getApiErrorMessage } from "@/lib/services/admin";
import { useOcrConfig } from "@/contexts/ocr-config-context";
import { toast } from "sonner";
import type { DocumentLogEntry } from "@/lib/types/document";
import { LogTable, getDotColor } from "@/components/documents/log-table";
import type { UserDatasetItemChild, UserDatasetFolderContents } from "@/lib/types/user";

function getPipelineBadge(status: "completed" | "processing" | "pending" | "failed") {
  const variants: Record<string, string> = {
    completed: "bg-chart-3/10 text-chart-3",
    processing: "bg-chart-4/10 text-chart-4",
    pending: "bg-muted text-muted-foreground",
    failed: "bg-destructive/10 text-destructive",
  };
  return variants[status] ?? "bg-muted text-muted-foreground";
}

function getOcrStatus(item: UserDatasetItemChild): "completed" | "processing" | "pending" | "failed" {
  if (item.itemType !== "Document" || !item.item) return "pending";
  const s = item.item.job?.statusOcr;
  if (s === "Succeeded") return "completed";
  if (s === "Processing") return "processing";
  if (s === "Failed") return "failed";
  if (item.item.isOcred) return "completed";
  return "pending";
}

function getQaStatus(item: UserDatasetItemChild): "completed" | "processing" | "pending" | "failed" {
  if (item.itemType !== "Document" || !item.item) return "pending";
  const s = item.item.job?.statusGenQa;
  if (s === "Succeeded") return "completed";
  if (s === "Processing") return "processing";
  if (s === "Failed") return "failed";
  if (item.item.isQaGenerated) return "completed";
  return "pending";
}

function SSESubscriber({
  documentId,
  type,
  onMessage,
}: {
  documentId: string;
  type: "ocr" | "gen-qa";
  onMessage: (data: DocumentLogEntry) => void;
}) {
  useDocumentSSE({ documentId, type, enabled: true, onMessage });
  return null;
}

export default function DatasetDetailPage() {
  const params = useParams();
  const router = useRouter();
  const datasetId = params.datasetId as string;
  const [parentId, setParentId] = useState<string | null>(null);
  const [path, setPath] = useState<{ id: string | null; name: string }[]>([
    { id: null, name: "Root" },
  ]);

  const queryClient = useQueryClient();
  const { ocrModelId } = useOcrConfig();

  const [isFolderDialogOpen, setIsFolderDialogOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [folderError, setFolderError] = useState("");

  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isLogOpen, setIsLogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<UserDatasetItemChild | null>(null);

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<UserDatasetItemChild | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewPending, setPreviewPending] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<UserDatasetItemChild | null>(null);

  const [activeTaskMenu, setActiveTaskMenu] = useState<string | null>(null);

  const [activeSseDocs, setActiveSseDocs] = useState<Map<string, "ocr" | "gen-qa">>(new Map());
  const [sseLogsByDoc, setSseLogsByDoc] = useState<Record<string, DocumentLogEntry[]>>({});
  const [logTab, setLogTab] = useState<"ocr" | "gen-qa">("ocr");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [downloading, setDownloading] = useState<{ docId: string; scope: string } | null>(null);

  const createFolderMutation = useMutation({
    mutationFn: (name: string) => {
      const formData = new FormData();
      formData.append("type", "0");
      formData.append("name", name);
      if (parentId) formData.append("parentId", parentId);
      return userService.createMyDatasetItem(datasetId, formData);
    },
    onSuccess: (data) => {
      queryClient.setQueryData<UserDatasetFolderContents>(
        ["user", "dataset-items", datasetId, parentId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: [
              ...old.items,
              {
                id: data.itemId,
                name: data.name,
                itemType: data.itemType,
                documentId: data.documentId,
                createdAt: data.createdAt,
                item: data.item,
              },
            ],
            childCount: old.childCount + 1,
          };
        },
      );
      setIsFolderDialogOpen(false);
      setFolderName("");
      setFolderError("");
    },
    onError: (err) => {
      setFolderError(getApiErrorMessage(err));
    },
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append("type", "1");
      if (parentId) formData.append("parentId", parentId);
      formData.append("file", file);
      return userService.createMyDatasetItem(datasetId, formData);
    },
    onSuccess: (data) => {
      queryClient.setQueryData<UserDatasetFolderContents>(
        ["user", "dataset-items", datasetId, parentId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: [
              ...old.items,
              {
                id: data.itemId,
                name: data.name,
                itemType: data.itemType,
                documentId: data.documentId,
                createdAt: data.createdAt,
                item: data.item,
              },
            ],
            childCount: old.childCount + 1,
          };
        },
      );
      setIsUploadDialogOpen(false);
      setUploadFile(null);
      setUploadError("");
    },
    onError: (err) => {
      setUploadError(getApiErrorMessage(err));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (itemId: string) =>
      userService.deleteMyDatasetItem(datasetId, itemId),
    onSuccess: (_data, itemId) => {
      queryClient.setQueryData<UserDatasetFolderContents>(
        ["user", "dataset-items", datasetId, parentId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.filter((i) => i.id !== itemId),
            childCount: Math.max(0, old.childCount - 1),
          };
        },
      );
      toast.success("Document deleted");
      setDeleteTarget(null);
      setIsDeleteOpen(false);
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
      setDeleteTarget(null);
      setIsDeleteOpen(false);
    },
  });

  const triggerOcrMutation = useMutation({
    mutationFn: ({ documentId, modelId }: { documentId: string; modelId: string }) => documentService.triggerOcr(documentId, modelId),
    onSuccess: (_data, { documentId }) => {
      toast.success("OCR processing started");
      queryClient.setQueryData<UserDatasetFolderContents>(
        ["user", "dataset-items", datasetId, parentId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.map((i) =>
              i.documentId === documentId
                ? { ...i, item: { fileName: i.item?.fileName ?? i.name, status: "ProcessingOcr", isOcred: i.item?.isOcred ?? false, isQaGenerated: i.item?.isQaGenerated ?? false, job: { ocrJobId: i.item?.job?.ocrJobId ?? null, genQaJobId: i.item?.job?.genQaJobId ?? null, statusOcr: "Pending", statusGenQa: i.item?.job?.statusGenQa ?? null } } }
                : i
            ),
          };
        },
      );
      setActiveSseDocs((prev) => new Map(prev).set(documentId, "ocr"));
      setSseLogsByDoc((prev) => ({ ...prev, [documentId]: [] }));
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const triggerGenQaMutation = useMutation({
    mutationFn: (documentId: string) => documentService.triggerGenQa(documentId),
    onSuccess: (_data, documentId) => {
      toast.success("QA generation started");
      queryClient.setQueryData<UserDatasetFolderContents>(
        ["user", "dataset-items", datasetId, parentId],
        (old) => {
          if (!old) return old;
          return {
            ...old,
            items: old.items.map((i) =>
              i.documentId === documentId
                ? { ...i, item: { fileName: i.item?.fileName ?? i.name, status: "ProcessingGenQa", isOcred: i.item?.isOcred ?? false, isQaGenerated: i.item?.isQaGenerated ?? false, job: { ocrJobId: i.item?.job?.ocrJobId ?? null, genQaJobId: i.item?.job?.genQaJobId ?? null, statusOcr: i.item?.job?.statusOcr ?? null, statusGenQa: "Pending" } } }
                : i
            ),
          };
        },
      );
      setActiveSseDocs((prev) => new Map(prev).set(documentId, "gen-qa"));
      setSseLogsByDoc((prev) => ({ ...prev, [documentId]: [] }));
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const cancelOcrMutation = useMutation({
    mutationFn: (documentId: string) => documentService.cancelOcr(documentId),
    onSuccess: () => {
      toast.success("OCR cancelled");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const cancelGenQaMutation = useMutation({
    mutationFn: (documentId: string) => documentService.cancelGenQa(documentId),
    onSuccess: () => {
      toast.success("QA generation cancelled");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err));
    },
  });

  const {
    data: dataset,
    isPending: detailPending,
    refetch: refetchDataset,
    isFetching: isDatasetFetching,
  } = useQuery({
    queryKey: ["user", "dataset", datasetId],
    queryFn: () => userService.getMyDatasetById(datasetId),
  });

  const {
    data: folderContents,
    isPending: itemsPending,
    refetch: refetchItems,
    isFetching: isItemsFetching,
  } = useQuery({
    queryKey: ["user", "dataset-items", datasetId, parentId],
    queryFn: () => userService.getMyDatasetItems(datasetId, parentId ?? undefined),
  });

  const isRefreshing = isDatasetFetching || isItemsFetching;

  const handleRefresh = async () => {
    try {
      await Promise.all([
        refetchDataset({ throwOnError: true }),
        refetchItems({ throwOnError: true }),
      ]);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      queryClient.resetQueries({ queryKey: ["user", "dataset", datasetId] });
      queryClient.resetQueries({ queryKey: ["user", "dataset-items", datasetId, parentId] });
    }
  };

  const handleSseMessage = useCallback(
    (docId: string, type: "ocr" | "gen-qa", data: DocumentLogEntry) => {
      const doUpdate = () => {
        setSseLogsByDoc((prev) => ({
          ...prev,
          [docId]: [...(prev[docId] ?? []), data],
        }));

        const isProcessingStatus =
          data.status === "Processing" ||
          data.status === "ProcessingOcr" ||
          data.status === "ProcessingGenQa";

        if (
          isProcessingStatus ||
          data.status === "Succeeded" ||
          data.status === "Successed" ||
          data.status === "Failed" ||
          data.status === "Canceled"
        ) {
          const isTerminal = !isProcessingStatus;
          const docStatus = isProcessingStatus
            ? (type === "ocr" ? "ProcessingOcr" : "ProcessingGenQa")
            : data.status === "Succeeded" || data.status === "Successed"
              ? "Successed"
              : data.status;
          const jobStatus = isProcessingStatus ? "Processing" : data.status;
          const isSuccess = data.status === "Succeeded" || data.status === "Successed";
          queryClient.setQueryData<UserDatasetFolderContents>(
            ["user", "dataset-items", datasetId, parentId],
            (old) => {
              if (!old) return old;
              return {
                ...old,
                items: old.items.map((i) =>
                  i.documentId === docId
                    ? {
                        ...i,
                        item: {
                          fileName: i.item?.fileName ?? i.name,
                          status: docStatus,
                          isOcred: type === "ocr" ? isSuccess : (i.item?.isOcred ?? false),
                          isQaGenerated: type === "gen-qa" ? isSuccess : (i.item?.isQaGenerated ?? false),
                          job: {
                            ocrJobId: i.item?.job?.ocrJobId ?? null,
                            genQaJobId: i.item?.job?.genQaJobId ?? null,
                            statusOcr: type === "ocr" ? jobStatus : (i.item?.job?.statusOcr ?? null),
                            statusGenQa: type === "gen-qa" ? jobStatus : (i.item?.job?.statusGenQa ?? null),
                          },
                        },
                      }
                    : i
                ),
              };
            },
          );
          if (isTerminal) {
            setActiveSseDocs((prev) => {
              const next = new Map(prev);
              next.delete(docId);
              return next;
            });
          }
        }
      };

      if (
        data.status === "Processing" ||
        data.status === "ProcessingOcr" ||
        data.status === "ProcessingGenQa"
      ) {
        flushSync(doUpdate);
      } else {
        doUpdate();
      }
    },
    [queryClient, datasetId, parentId]
  );



  const navigateTo = (id: string, name: string) => {
    setParentId(id);
    setPath((prev) => {
      const idx = prev.findIndex((p) => p.id === id);
      if (idx >= 0) return prev.slice(0, idx + 1);
      return [...prev, { id, name }];
    });
  };

  const processingSseDocs = useMemo(() => {
    const map = new Map<string, "ocr" | "gen-qa">();
    if (!folderContents?.items) return map;
    for (const item of folderContents.items) {
      if (item.itemType !== "Document" || !item.documentId) continue;
      const status = item.item?.status;
      if (status === "ProcessingOcr") map.set(item.documentId, "ocr");
      if (status === "ProcessingGenQa") map.set(item.documentId, "gen-qa");
    }
    return map;
  }, [folderContents]);

  const allSseDocs = useMemo(() => {
    const merged = new Map(activeSseDocs);
    for (const [docId, type] of processingSseDocs) {
      if (!merged.has(docId)) merged.set(docId, type);
    }
    return merged;
  }, [activeSseDocs, processingSseDocs]);

  const currentFolderName = parentId && path.length > 1
    ? path[path.length - 1].name
    : null;

  return (
    <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className={cn("bg-surface-container-lowest border-r border-border z-20 flex flex-col py-6 transition-all duration-200", sidebarCollapsed ? "w-14 px-2" : "w-64 px-4")}>
        <div className={cn("flex items-center mb-8", sidebarCollapsed ? "justify-center px-0" : "px-2")}>
          {sidebarCollapsed ? (
            <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(false)} className="rounded-lg size-8 text-muted-foreground hover:text-foreground">
              <PanelLeft className="size-4" />
            </Button>
          ) : (
            <div className="flex items-center justify-between w-full">
              <div className="flex flex-col gap-0.5">
                <h1 className="text-lg font-bold tracking-tight">Cognitive</h1>
                <p className="text-[9px] font-bold tracking-[0.2em] text-primary uppercase">Datasets</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setSidebarCollapsed(true)} className="rounded-lg size-7 text-muted-foreground hover:text-foreground">
                <PanelLeftClose className="size-4" />
              </Button>
            </div>
          )}
        </div>
        <nav className="flex flex-col gap-1">
          <Link
            href="/dashboard"
            className={cn("flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-medium transition-colors text-muted-foreground hover:bg-muted hover:text-foreground", sidebarCollapsed && "justify-center px-0")}
            title={sidebarCollapsed ? "Dashboard" : undefined}
          >
            <LayoutGrid className="size-4 shrink-0" />
            {!sidebarCollapsed && <span>Dashboard</span>}
          </Link>
          <Link
            href="/datasets"
            className={cn("flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-medium transition-colors bg-primary/10 text-primary", sidebarCollapsed && "justify-center px-0")}
            title={sidebarCollapsed ? "Datasets" : undefined}
          >
            <Database className="size-4 shrink-0" />
            {!sidebarCollapsed && <span>Datasets</span>}
          </Link>
        </nav>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        {/* Header */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-background shrink-0">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="rounded-lg h-8 w-8 text-muted-foreground"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild className="text-sm">
                    <Link href="/datasets">Datasets</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink
                    href="#"
                    onClick={(e) => { e.preventDefault(); setParentId(null); setPath([{ id: null, name: "Root" }]); }}
                    className={!parentId ? "font-semibold text-sm" : "text-sm"}
                  >
                    {detailPending ? <Skeleton className="h-4 w-24" /> : dataset?.name}
                  </BreadcrumbLink>
                </BreadcrumbItem>
                {parentId && path.slice(1).map((p, idx) => (
                  <div key={p.id} className="flex items-center gap-1.5">
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      {idx === path.slice(1).length - 1 ? (
                        <BreadcrumbPage className="font-semibold text-sm">{p.name}</BreadcrumbPage>
                      ) : (
                        <BreadcrumbLink
                          href="#"
                          onClick={(e) => { e.preventDefault(); navigateTo(p.id!, p.name); }}
                          className="text-sm"
                        >
                          {p.name}
                        </BreadcrumbLink>
                      )}
                    </BreadcrumbItem>
                  </div>
                ))}
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex-1 max-w-md relative mx-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search items..."
              className="pl-10 bg-muted border-none rounded-lg h-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="rounded-lg h-9 w-9 text-muted-foreground">
              <Bell className="size-4" />
            </Button>
            <OcrModelSelector />
            <UserProfile showName={false} />
          </div>
        </header>

        {/* Content */}
        <ScrollArea className="flex-1 min-h-0">
          <div className="p-6">
            <div className="space-y-6">
              {/* Title + Toolbar */}
              <div className="flex justify-between items-end">
                <div className="space-y-1">
                  <h2 className="text-2xl font-bold tracking-tight">
                    {detailPending ? <Skeleton className="h-7 w-48" /> : (currentFolderName ?? dataset?.name)}
                  </h2>
                  <div className="text-sm text-muted-foreground">
                    {detailPending ? <Skeleton className="h-4 w-36 mt-1" /> : (
                      parentId
                        ? `${dataset?.name} \u2192 ${folderContents?.childCount ?? 0} items`
                        : dataset?.description || "Manage documents in this dataset"
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleRefresh}
                    disabled={!!isRefreshing}
                    className="rounded-lg gap-1.5 h-9 text-xs"
                  >
                    <RotateCw className={cn("size-3.5", isRefreshing && "animate-spin")} />
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setIsFolderDialogOpen(true)}
                    className="rounded-lg gap-1.5 h-9 text-xs"
                  >
                    <FolderPlus className="size-3.5" /> New Folder
                  </Button>
                  <Button
                    onClick={() => setIsUploadDialogOpen(true)}
                    className="bg-primary hover:bg-primary/90 text-white rounded-lg gap-1.5 h-9 text-xs"
                  >
                    <Upload className="size-3.5" /> Upload
                  </Button>
                </div>
              </div>

              {/* Table */}
              <div className="bg-card border border-border rounded-xl overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow className="border-b border-border">
                      <TableHead className="w-24 text-[10px] font-semibold uppercase text-muted-foreground pl-5 py-3">
                        ID / Type
                      </TableHead>
                      <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground py-3">
                        Name
                      </TableHead>
                      <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground py-3 text-center">
                        Pipeline
                      </TableHead>
                      <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground py-3 text-center">
                        Process
                      </TableHead>
                      <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground py-3">
                        Latest Log
                      </TableHead>
                      <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground py-3 pr-5 text-right">
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {itemsPending || isRefreshing ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i} className="border-b border-border">
                          <TableCell className="pl-5 py-4"><Skeleton className="h-4 w-16" /></TableCell>
                          <TableCell className="py-4"><Skeleton className="h-4 w-36" /></TableCell>
                          <TableCell className="py-4 text-center"><Skeleton className="h-4 w-20 mx-auto" /></TableCell>
                          <TableCell className="py-4 text-center"><Skeleton className="h-7 w-14 mx-auto rounded-lg" /></TableCell>
                          <TableCell className="py-4"><Skeleton className="h-4 w-28" /></TableCell>
                          <TableCell className="py-4 pr-5 text-right"><Skeleton className="h-7 w-7 ml-auto rounded-md" /></TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <>
                        {/* Folders */}
                        {folderContents?.items
                          .filter((item) => item.itemType === "Folder")
                          .map((folder) => (
                            <TableRow
                              key={folder.id}
                              className="border-b border-border hover:bg-muted/30 cursor-pointer group"
                              onClick={() => navigateTo(folder.id, folder.name)}
                            >
                              <TableCell className="pl-5 py-4">
                                <div className="flex items-center gap-2.5">
                                  <Folder className="size-4 text-chart-4" />
                                  <span className="font-mono text-[10px] text-muted-foreground uppercase">Folder</span>
                                </div>
                              </TableCell>
                              <TableCell className="py-4">
                                <span className="text-sm font-medium">{folder.name}</span>
                              </TableCell>
                              <TableCell className="py-4 text-center">
                                <Badge variant="secondary" className="rounded-md text-[9px] font-semibold uppercase px-2 py-0.5">
                                  {folderContents.items.filter((i) => i.itemType === "Document").length} docs
                                </Badge>
                              </TableCell>
                              <TableCell className="py-4 text-center text-xs text-muted-foreground">\u2014</TableCell>
                              <TableCell className="py-4 text-xs text-muted-foreground italic">Subfolder</TableCell>
                              <TableCell className="py-4 pr-5 text-right">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-7 rounded-md text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeleteTarget(folder);
                                    setIsDeleteOpen(true);
                                  }}
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}

                        {/* Documents */}
                        {folderContents?.items
                          .filter((item) => item.itemType === "Document")
                          .map((doc) => (
                            <TableRow key={doc.id} className="border-b border-border hover:bg-muted/30 group">
                              <TableCell className="pl-5 py-4">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className="flex items-center gap-2.5">
                                      <FileCode2 className="size-4 text-muted-foreground shrink-0" />
                                      <span className="font-mono text-[10px] text-muted-foreground uppercase truncate block max-w-[50px] cursor-default">
                                        {doc.id.slice(0, 8)}
                                      </span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent side="bottom" className="max-w-[200px] break-all">
                                    <p className="font-mono text-xs">{doc.id}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TableCell>
                              <TableCell className="py-4">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={() => {
                                        if (doc.documentId) {
                                          const p = new URLSearchParams({
                                            name: doc.item?.fileName ?? doc.name,
                                            status: doc.item?.status ?? "",
                                            createdAt: doc.createdAt,
                                            dsName: dataset?.name ?? "",
                                          });
                                          router.push(`/datasets/${datasetId}/documents/${doc.documentId}?${p.toString()}`);
                                        }
                                      }}
                                      className="text-sm font-medium truncate block max-w-[180px] text-left hover:text-primary transition-colors"
                                    >
                                      {doc.item?.fileName ?? doc.name}
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent side="bottom">
                                    <p className="text-xs">{doc.item?.fileName ?? doc.name}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TableCell>
                              <TableCell className="py-4">
                                <div className="flex items-center justify-center gap-1.5">
                                  {(["ocr", "qa"] as const).map((t) => {
                                    const status = t === "ocr" ? getOcrStatus(doc) : getQaStatus(doc);
                                    const label = t === "ocr" ? "OCR" : "QA";
                                    return (
                                      <Badge
                                        key={t}
                                        variant="secondary"
                                        className={cn(
                                          "rounded-md text-[9px] font-semibold uppercase px-2 py-0.5",
                                          getPipelineBadge(status)
                                        )}
                                      >
                                        {status === "completed" && <CheckCircle2 className="size-2.5 mr-0.5 inline" />}
                                        {status === "processing" ? `${label}ing` : label}
                                      </Badge>
                                    );
                                  })}
                                </div>
                              </TableCell>
                              <TableCell className="py-4 text-center">
                                <DropdownMenu open={activeTaskMenu === doc.documentId} onOpenChange={(open) => setActiveTaskMenu(open ? doc.documentId ?? null : null)}>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className="rounded-lg h-7 px-2.5 gap-1.5 text-[10px] font-medium">
                                      Task <ChevronDown className="size-3 opacity-40" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="center" className="w-44 rounded-lg p-1.5">
                                    {doc.item?.status === "ProcessingOcr" ? (
                                      <DropdownMenuItem
                                        className="rounded-md gap-2.5 text-xs text-destructive cursor-pointer"
                                        disabled={cancelOcrMutation.isPending}
                                        onSelect={(e) => e.preventDefault()}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (doc.documentId) cancelOcrMutation.mutate(doc.documentId, { onSettled: () => setActiveTaskMenu(null) });
                                        }}
                                      >
                                        {cancelOcrMutation.isPending ? (
                                          <><Loader2 className="size-3 animate-spin mr-1" /> Cancelling OCR...</>
                                        ) : (
                                          "Cancel OCR"
                                        )}
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem
                                        className="rounded-md gap-2.5 text-xs cursor-pointer"
                                        disabled={triggerOcrMutation.isPending || getOcrStatus(doc) === "processing"}
                                        onSelect={(e) => e.preventDefault()}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (doc.documentId) triggerOcrMutation.mutate({ documentId: doc.documentId, modelId: ocrModelId }, { onSettled: () => setActiveTaskMenu(null) });
                                        }}
                                      >
                                        {triggerOcrMutation.isPending ? (
                                          <><Loader2 className="size-3 animate-spin mr-1" /> Triggering OCR...</>
                                        ) : (
                                          "Trigger OCR"
                                        )}
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    {doc.item?.status === "ProcessingGenQa" ? (
                                      <DropdownMenuItem
                                        className="rounded-md gap-2.5 text-xs text-destructive cursor-pointer"
                                        disabled={cancelGenQaMutation.isPending}
                                        onSelect={(e) => e.preventDefault()}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (doc.documentId) cancelGenQaMutation.mutate(doc.documentId, { onSettled: () => setActiveTaskMenu(null) });
                                        }}
                                      >
                                        {cancelGenQaMutation.isPending ? (
                                          <><Loader2 className="size-3 animate-spin mr-1" /> Cancelling GenQA...</>
                                        ) : (
                                          "Cancel GenQA"
                                        )}
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem
                                        disabled={getOcrStatus(doc) !== "completed" || triggerGenQaMutation.isPending || getQaStatus(doc) === "processing"}
                                        className={cn(
                                          "rounded-md gap-2.5 text-xs cursor-pointer",
                                          getOcrStatus(doc) !== "completed" && "opacity-70"
                                        )}
                                        onSelect={(e) => e.preventDefault()}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (doc.documentId) triggerGenQaMutation.mutate(doc.documentId, { onSettled: () => setActiveTaskMenu(null) });
                                        }}
                                      >
                                        <div className="flex flex-col gap-0.5">
                                          <span>{triggerGenQaMutation.isPending ? <><Loader2 className="size-3 animate-spin mr-1" /> Triggering GenQA...</> : "Trigger GenQA"}</span>
                                          {getOcrStatus(doc) !== "completed" && (
                                            <span className="text-[9px] font-semibold uppercase text-red-600">Requires OCR</span>
                                          )}
                                        </div>
                                      </DropdownMenuItem>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                              <TableCell className="py-4">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <button
                                      onClick={() => {
                                        setSelectedItem(doc);
                                        setIsLogOpen(true);
                                      }}
                                      className="text-xs text-muted-foreground truncate max-w-[180px] cursor-pointer hover:text-primary transition-colors flex items-center gap-1.5 group/log"
                                    >
                                      {(() => {
                                        const latestEntry = sseLogsByDoc[doc.documentId ?? ""]?.at(-1);
                                        const status = latestEntry?.status ?? doc.item?.status ?? "";
                                        const msg = latestEntry?.message ?? doc.item?.status ?? "No activity";
                                        return (
                                          <>
                                            <div className={cn("size-1.5 rounded-full shrink-0 transition-colors", getDotColor(status))} />
                                            <span className="truncate">{msg}</span>
                                          </>
                                        );
                                      })()}
                                    </button>
                                  </TooltipTrigger>
                                  <TooltipContent side="bottom" className="max-w-[280px]">
                                    <p className="text-xs">{sseLogsByDoc[doc.documentId ?? ""]?.at(-1)?.message ?? doc.item?.status ?? "No activity yet"}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TableCell>
                              <TableCell className="py-4 pr-5">
                                <div className="flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-7 rounded-md text-muted-foreground hover:text-destructive"
                                    onClick={() => {
                                      setDeleteTarget(doc);
                                      setIsDeleteOpen(true);
                                    }}
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="size-7 rounded-md text-muted-foreground hover:text-primary">
                                        <MoreVertical className="size-3.5" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-52 rounded-lg p-1.5">
                                      <DropdownMenuItem
                                        className="rounded-md gap-2.5 text-xs cursor-pointer"
                                      onClick={() => {
                                        if (doc.documentId) {
                                          const p = new URLSearchParams({
                                            name: doc.item?.fileName ?? doc.name,
                                            status: doc.item?.status ?? "",
                                            createdAt: doc.createdAt,
                                            dsName: dataset?.name ?? "",
                                          });
                                          router.push(`/datasets/${datasetId}/documents/${doc.documentId}?${p.toString()}`);
                                        }
                                      }}
                                      >
                                        <Eye className="size-3.5" /> View Details
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        className="rounded-md gap-2.5 text-xs cursor-pointer"
                                        onClick={async (e) => {
                                          e.preventDefault();
                                          if (!doc.documentId) return;
                                          setPreviewItem(doc);
                                          setIsPreviewOpen(true);
                                          setPreviewPending(true);
                                          const base = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || "http://localhost:5184";
                                          try {
                                            const res = await fetch(`${base}/api/v1/documents/${doc.documentId}/download?scope=original`, { credentials: "include" });
                                            if (!res.ok) throw new Error("Failed");
                                            const blob = await res.blob();
                                            const url = URL.createObjectURL(blob);
                                            setPreviewUrl(url);
                                          } catch {
                                            setPreviewUrl(null);
                                          }
                                          setPreviewPending(false);
                                        }}
                                      >
                                        <Eye className="size-3.5" /> Preview Original
                                      </DropdownMenuItem>
                                      <DropdownMenuItem className="rounded-md gap-2.5 text-xs cursor-pointer">
                                        <Pencil className="size-3.5" /> Rename
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator className="bg-border my-1" />
                                      <DropdownMenuItem
                                        disabled={downloading?.docId === doc.documentId}
                                        className={cn(
                                          "rounded-md gap-2.5 text-xs cursor-pointer",
                                          downloading?.docId === doc.documentId && "opacity-50"
                                        )}
                                        onClick={async (e) => {
                                          e.preventDefault();
                                          if (!doc.documentId || downloading?.docId === doc.documentId) return;
                                          setDownloading({ docId: doc.documentId, scope: "original" });
                                          try {
                                            await documentService.download(doc.documentId, "original", doc.item?.fileName ?? undefined);
                                          } catch (err) {
                                            toast.error(getApiErrorMessage(err));
                                          } finally {
                                            setDownloading(null);
                                          }
                                        }}
                                      >
                                        {downloading?.docId === doc.documentId && downloading?.scope === "original" ? (
                                          <Loader2 className="size-3.5 animate-spin" />
                                        ) : (
                                          <Upload className="size-3.5" />
                                        )} Download Uploaded File
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        disabled={getOcrStatus(doc) !== "completed" || downloading?.docId === doc.documentId}
                                        className={cn(
                                          "rounded-md gap-2.5 text-xs cursor-pointer",
                                          (getOcrStatus(doc) !== "completed" || downloading?.docId === doc.documentId) && "opacity-70"
                                        )}
                                        onClick={async (e) => {
                                          e.preventDefault();
                                          if (!doc.documentId || downloading?.docId === doc.documentId) return;
                                          setDownloading({ docId: doc.documentId, scope: "ocr-markdown" });
                                          try {
                                            await documentService.download(doc.documentId, "ocr-markdown", doc.item?.fileName ?? undefined);
                                          } catch (err) {
                                            toast.error(getApiErrorMessage(err));
                                          } finally {
                                            setDownloading(null);
                                          }
                                        }}
                                      >
                                        {downloading?.docId === doc.documentId && downloading?.scope === "ocr-markdown" ? (
                                          <Loader2 className="size-3.5 animate-spin" />
                                        ) : (
                                          <FileCode2 className="size-3.5" />
                                        )} Download OCR Result
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        disabled={getQaStatus(doc) !== "completed" || downloading?.docId === doc.documentId}
                                        className={cn(
                                          "rounded-md gap-2.5 text-xs cursor-pointer",
                                          (getQaStatus(doc) !== "completed" || downloading?.docId === doc.documentId) && "opacity-70"
                                        )}
                                        onClick={async (e) => {
                                          e.preventDefault();
                                          if (!doc.documentId || downloading?.docId === doc.documentId) return;
                                          setDownloading({ docId: doc.documentId, scope: "qa-markdown" });
                                          try {
                                            await documentService.download(doc.documentId, "qa-markdown", doc.item?.fileName ?? undefined);
                                          } catch (err) {
                                            toast.error(getApiErrorMessage(err));
                                          } finally {
                                            setDownloading(null);
                                          }
                                        }}
                                      >
                                        {downloading?.docId === doc.documentId && downloading?.scope === "qa-markdown" ? (
                                          <Loader2 className="size-3.5 animate-spin" />
                                        ) : (
                                          <FileText className="size-3.5" />
                                        )} Download GenQA Data
                                      </DropdownMenuItem>
                                      <DropdownMenuSeparator className="bg-border my-1" />
                                      <DropdownMenuItem
                                        disabled={downloading?.docId === doc.documentId}
                                        className={cn(
                                          "rounded-md gap-2.5 text-xs cursor-pointer font-medium text-primary",
                                          downloading?.docId === doc.documentId && "opacity-50"
                                        )}
                                        onClick={async (e) => {
                                          e.preventDefault();
                                          if (!doc.documentId || downloading?.docId === doc.documentId) return;
                                          setDownloading({ docId: doc.documentId, scope: "all" });
                                          try {
                                            await documentService.download(doc.documentId, "all", doc.item?.fileName ?? undefined);
                                          } catch (err) {
                                            toast.error(getApiErrorMessage(err));
                                          } finally {
                                            setDownloading(null);
                                          }
                                        }}
                                      >
                                        {downloading?.docId === doc.documentId && downloading?.scope === "all" ? (
                                          <Loader2 className="size-3.5 animate-spin" />
                                        ) : (
                                          <Sparkles className="size-3.5" />
                                        )} Download All Assets
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}

                        {/* Empty */}
                        {(!folderContents || folderContents.items.length === 0) && (
                          <TableRow>
                            <TableCell colSpan={6} className="px-5 py-8 text-center text-sm text-muted-foreground">
                              No items in this location.
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* SSE Subscribers — one per active processing document */}
      {Array.from(allSseDocs.entries()).map(([docId, type]) => (
        <SSESubscriber
          key={docId + type}
          documentId={docId}
          type={type}
          onMessage={(data) => handleSseMessage(docId, type, data)}
        />
      ))}

      {/* Intelligence Log Sheet */}
      <Sheet open={isLogOpen} onOpenChange={setIsLogOpen}>
        <SheetContent showCloseButton={false} className="w-[800px] !max-w-[800px] p-0 border-l border-border bg-background">
          <div className="flex flex-col h-full overflow-y-auto">
            <SheetHeader className="flex flex-row items-center justify-between space-y-0 p-6 pb-4 border-b border-border">
              <div className="flex flex-col gap-1 min-w-0">
                <SheetTitle className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Intelligence Log
                </SheetTitle>
                <p className="text-sm font-medium truncate max-w-[320px]">
                  {selectedItem?.item?.fileName ?? selectedItem?.name}
                </p>
              </div>
              <Button variant="ghost" size="icon" className="rounded-lg size-8 bg-muted shrink-0" onClick={() => setIsLogOpen(false)}>
                <X className="size-4" />
              </Button>
            </SheetHeader>

            <div className="flex-1 p-6">
              <Tabs value={logTab} onValueChange={(v) => setLogTab(v as "ocr" | "gen-qa")} className="space-y-4">
                <TabsList className="bg-muted/50 p-1 rounded-lg h-9">
                  <TabsTrigger value="ocr" className="rounded-md text-xs font-medium px-4 h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    Log OCR
                  </TabsTrigger>
                  <TabsTrigger value="gen-qa" className="rounded-md text-xs font-medium px-4 h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    Log QA
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="ocr" className="mt-0">
                  <LogTable
                    logs={sseLogsByDoc[selectedItem?.documentId ?? ""]?.filter((l) => l.processType === "ocr" || !l.processType) ?? []}
                    isPending={false}
                  />
                </TabsContent>

                <TabsContent value="gen-qa" className="mt-0">
                  <LogTable
                    logs={sseLogsByDoc[selectedItem?.documentId ?? ""]?.filter((l) => l.processType === "gen-qa") ?? []}
                    isPending={false}
                  />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* New Folder Dialog */}
      <Dialog open={isFolderDialogOpen} onOpenChange={setIsFolderDialogOpen}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">New Folder</DialogTitle>
            <DialogDescription className="text-sm">
              Create a new folder in the current location.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Folder Name</label>
              <Input
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="e.g., Reports 2025"
                className="rounded-lg h-9"
              />
            </div>
            {folderError && (
              <p className="text-xs text-destructive text-center">{folderError}</p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsFolderDialogOpen(false);
                setFolderName("");
                setFolderError("");
              }}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!folderName.trim()) return;
                setFolderError("");
                createFolderMutation.mutate(folderName.trim());
              }}
              size="sm"
              disabled={!folderName.trim() || createFolderMutation.isPending}
              className="rounded-lg"
            >
              {createFolderMutation.isPending ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Document Dialog */}
      <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Upload Document</DialogTitle>
            <DialogDescription className="text-sm">
              Upload a PDF document to the current location.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">File (PDF only)</label>
              <div
                className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadFile ? (
                  <div className="flex items-center justify-center gap-2">
                    <FileText className="size-4 text-muted-foreground shrink-0" />
                    <span className="text-sm font-medium truncate max-w-[180px]">{uploadFile.name}</span>
                    <button
                      className="size-5 rounded-full flex items-center justify-center hover:bg-muted transition-colors shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        setUploadFile(null);
                        setUploadError("");
                      }}
                    >
                      <X className="size-3 text-muted-foreground" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="size-6 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">Click to select a PDF file</p>
                    <p className="text-xs text-muted-foreground mt-1">Max 100MB</p>
                  </>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 100 * 1024 * 1024) {
                    setUploadError("File size exceeds 100MB limit");
                    return;
                  }
                  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
                    setUploadError("Only PDF files are supported");
                    return;
                  }
                  setUploadFile(file);
                  setUploadError("");
                }}
              />
            </div>
            {uploadError && (
              <p className="text-xs text-destructive text-center">{uploadError}</p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsUploadDialogOpen(false);
                setUploadFile(null);
                setUploadError("");
              }}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!uploadFile) return;
                uploadMutation.mutate(uploadFile);
              }}
              size="sm"
              disabled={!uploadFile || uploadMutation.isPending}
              className="rounded-lg"
            >
              {uploadMutation.isPending ? "Uploading..." : "Upload"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Confirm Deletion</DialogTitle>
            <DialogDescription className="text-sm pt-1">
              Are you sure you want to delete <span className="font-medium text-foreground">&quot;{deleteTarget?.name}&quot;</span>?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDeleteTarget(null);
                setIsDeleteOpen(false);
              }}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (!deleteTarget) return;
                deleteMutation.mutate(deleteTarget.id);
              }}
              className="rounded-lg"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Preview Original Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={(open) => { if (!open) { setIsPreviewOpen(false); setPreviewUrl(null); setPreviewItem(null); } }}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-0 max-w-4xl h-[80vh] overflow-hidden">
          <div className="flex flex-col h-full">
            <DialogHeader className="flex flex-row items-center justify-between space-y-0 p-4 border-b border-border shrink-0">
              <DialogTitle className="text-sm font-semibold truncate">
                {previewItem?.item?.fileName ?? previewItem?.name ?? "Original Document"}
              </DialogTitle>
              <Button variant="ghost" size="icon" className="rounded-lg size-7" onClick={() => { setIsPreviewOpen(false); setPreviewUrl(null); setPreviewItem(null); }}>
                <X className="size-3.5" />
              </Button>
            </DialogHeader>
            <div className="flex-1 min-h-0">
              {previewPending ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
              ) : previewUrl ? (
                <iframe src={previewUrl} className="w-full h-full border-0" title="Original document" />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <Eye className="size-10 text-muted-foreground mb-3 opacity-30" />
                  <p className="text-sm text-muted-foreground">Unable to load original document</p>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
