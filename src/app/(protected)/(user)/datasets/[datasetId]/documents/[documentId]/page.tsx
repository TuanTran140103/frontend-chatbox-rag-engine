"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  LayoutGrid,
  Database,
  ChevronLeft,
  Bell,
  Search,
  FileCode2,
  CheckCircle2,
  X,
  Activity,
  Clock,
  FileText,
  Layers,
  MessageSquare,
  Loader2,
  Eye,
  PanelLeftClose,
  PanelLeft,
  FileJson,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserProfile } from "@/components/auth/user-profile";
import { OcrModelSelector } from "@/components/ocr-model-selector";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
// import {
//   Table,
//   TableBody,
//   TableCell,
//   TableHead,
//   TableHeader,
//   TableRow,
// } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { documentService } from "@/lib/services/documents";
import { LogTable, getStatusStyle } from "@/components/documents/log-table";
import { ExtractionTab } from "@/components/documents/extraction-tab";
import type { ChunkQAInfor } from "@/lib/types/document";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";

export default function DocumentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const datasetId = params.datasetId as string;
  const documentId = params.documentId as string;
  const [activeTab, setActiveTab] = useState("ocr");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showRawMarkdown, setShowRawMarkdown] = useState(false);
  const [showRawChunk, setShowRawChunk] = useState(false);
  const [selectedChunk, setSelectedChunk] = useState<ChunkQAInfor | null>(null);
  const [isQaSheetOpen, setIsQaSheetOpen] = useState(false);

  const docName = searchParams.get("name");
  const docStatus = searchParams.get("status");
  const docCreatedAt = searchParams.get("createdAt");
  const dsName = searchParams.get("dsName");

  const isProcessing = docStatus === "ProcessingOcr" || docStatus === "ProcessingGenQa";

  const { data: ocrTextRaw, isPending: ocrPending } = useQuery({
    queryKey: ["document", documentId, "ocr"],
    queryFn: () => documentService.getOcr(documentId),
    placeholderData: (prev) => prev,
  });

  const { data: summaryText, isPending: summaryPending } = useQuery({
    queryKey: ["document", documentId, "summary"],
    queryFn: () => documentService.getSummary(documentId),
  });

  const ocrText = ocrTextRaw;

  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalPending, setOriginalPending] = useState(false);
  const originalCacheRef = useRef<{ documentId: string; url: string } | null>(null);
  useEffect(() => {
    if (activeTab !== "original") return;
    if (originalCacheRef.current?.documentId === documentId) {
      setOriginalUrl(originalCacheRef.current.url);
      return;
    }
    setOriginalPending(true);
    const base = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || "http://localhost:5184";
    let cancelled = false;
    fetch(`${base}/api/v1/documents/${documentId}/download?scope=original`, { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch original file");
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        originalCacheRef.current = { documentId, url };
        setOriginalUrl(url);
        setOriginalPending(false);
      })
      .catch(() => {
        if (!cancelled) setOriginalPending(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, documentId]);

  useEffect(() => {
    return () => {
      if (originalCacheRef.current) {
        URL.revokeObjectURL(originalCacheRef.current.url);
      }
    };
  }, []);

  const { data: qaData, isPending: qaPending } = useQuery({
    queryKey: ["document", documentId, "qa"],
    queryFn: () => documentService.getQa(documentId),
    staleTime: Infinity,
    enabled: activeTab === "chunk-qa",
  });

  const { data: ocrLogs, isPending: ocrLogsPending } = useQuery({
    queryKey: ["document", documentId, "logs", "ocr"],
    queryFn: () => documentService.getLogs(documentId, "ocr"),
    staleTime: Infinity,
    retry: false,
  });

  const { data: genQaLogs, isPending: genQaLogsPending } = useQuery({
    queryKey: ["document", documentId, "logs", "gen-qa"],
    queryFn: () => documentService.getLogs(documentId, "gen-qa"),
    staleTime: Infinity,
    retry: false,
  });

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
              onClick={() => router.push(`/datasets/${datasetId}`)}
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
                  <BreadcrumbLink asChild className="text-sm">
                    <Link href={`/datasets/${datasetId}`}>{dsName || "Dataset"}</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="text-sm font-semibold">
                    {docName || documentId}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex-1 max-w-md relative mx-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search document..."
              className="pl-10 bg-muted border-none rounded-lg h-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            {docStatus && (
              <Badge
                variant="secondary"
                className={cn("rounded-md text-[10px] font-semibold px-2 py-0.5", getStatusStyle(docStatus))}
              >
                {docStatus === "Successed" && <CheckCircle2 className="size-2.5 mr-0.5 inline" />}
                {docStatus}
              </Badge>
            )}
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
              {/* Title */}
              <div className="space-y-1">
                <h2 className="text-2xl font-bold tracking-tight">
                  {docName || documentId}
                </h2>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  {docCreatedAt && (
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-3.5" />
                      {new Date(docCreatedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Tabs */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="bg-muted/50 p-1 rounded-lg h-9 overflow-x-auto flex-nowrap" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
                  <TabsTrigger value="ocr" className="rounded-md text-xs font-medium px-4 h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    <FileCode2 className="size-3.5 mr-1.5" /> OCR
                  </TabsTrigger>
                  <TabsTrigger value="chunk-qa" className="rounded-md text-xs font-medium px-4 h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    <Layers className="size-3.5 mr-1.5" /> Chunk QA
                  </TabsTrigger>
                  <TabsTrigger value="log-ocr" className="rounded-md text-xs font-medium px-4 h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    <Activity className="size-3.5 mr-1.5" /> Log OCR
                  </TabsTrigger>
                  <TabsTrigger value="log-qa" className="rounded-md text-xs font-medium px-4 h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    <Activity className="size-3.5 mr-1.5" /> Log QA
                  </TabsTrigger>
                  <TabsTrigger value="original" className="rounded-md text-xs font-medium px-4 h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    <Eye className="size-3.5 mr-1.5" /> Original
                  </TabsTrigger>
                  <TabsTrigger value="extraction" className="rounded-md text-xs font-medium px-4 h-7 data-[state=active]:bg-background data-[state=active]:shadow-sm">
                    <FileJson className="size-3.5 mr-1.5" /> Extraction
                  </TabsTrigger>
                </TabsList>

                {/* OCR Tab */}
                <TabsContent value="ocr" className="mt-0">
                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6">
                    {/* OCR Content */}
                    <div className="bg-card border border-border rounded-xl overflow-hidden">
                      <div className="px-5 py-3 border-b border-border bg-muted/50 flex items-center justify-between">
                        <h3 className="text-sm font-semibold flex items-center gap-2">
                          <FileCode2 className="size-4 text-muted-foreground" /> OCR Content
                        </h3>
                        {ocrText && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowRawMarkdown((v) => !v)}
                            className="rounded-lg h-7 text-[10px] font-semibold uppercase gap-1.5 text-muted-foreground hover:text-foreground"
                          >
                            <FileCode2 className="size-3" />
                            {showRawMarkdown ? "Rendered" : "Raw"}
                          </Button>
                        )}
                      </div>
                      {docStatus === "ProcessingOcr" && (
                        <div className="flex items-center gap-2 px-5 py-2.5 bg-chart-4/10 text-chart-4 text-xs font-medium border-b border-border">
                          <Loader2 className="size-3 animate-spin shrink-0" />
                          OCR is processing...
                        </div>
                      )}
                      {(() => {
                        const showSkeleton = ocrPending && !ocrTextRaw;
                        return (
                          <div className="p-5">
                            {showSkeleton ? (
                              <div className="space-y-2">
                                {Array.from({ length: 8 }).map((_, i) => (
                                  <Skeleton key={i} className="h-4 w-full" />
                                ))}
                              </div>
                            ) : ocrText ? (
                              showRawMarkdown ? (
                                <pre className="text-xs leading-relaxed text-foreground/80 font-mono whitespace-pre-wrap break-words bg-muted/30 p-4 rounded-lg overflow-x-auto max-h-[600px] overflow-y-auto">
                                  {ocrText}
                                </pre>
                              ) : (
                                <div className="prose-markdown text-sm leading-relaxed text-foreground/90">
                                  <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSanitize]} components={{ img: ({ src, alt, ...props }) => !src ? null : <img src={src} alt={alt} className="max-w-full h-auto rounded-lg my-2" {...props} /> }}>
                                    {ocrText}
                                  </ReactMarkdown>
                                </div>
                              )
                            ) : (
                              <div className="flex flex-col items-center justify-center py-16 text-center">
                                <FileCode2 className="size-10 text-muted-foreground mb-3 opacity-30" />
                                <p className="text-sm text-muted-foreground">{docStatus === "ProcessingOcr" ? "Waiting for OCR result..." : "No OCR content available"}</p>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    {/* Summary */}
                    <div className="bg-card border border-border rounded-xl overflow-hidden h-fit">
                      <div className="px-5 py-3 border-b border-border bg-muted/50">
                        <h3 className="text-sm font-semibold flex items-center gap-2">
                          <FileText className="size-4 text-muted-foreground" /> Summary
                        </h3>
                      </div>
                      <div className="p-5">
                        {summaryPending ? (
                          <div className="space-y-2">
                            {Array.from({ length: 4 }).map((_, i) => (
                              <Skeleton key={i} className="h-4 w-full" />
                            ))}
                          </div>
                        ) : summaryText ? (
                          <div className="prose-markdown text-sm leading-relaxed">
                            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSanitize]}>
                              {summaryText}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center py-12 text-center">
                            <FileText className="size-10 text-muted-foreground mb-3 opacity-30" />
                            <p className="text-sm text-muted-foreground">No summary available</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Chunk QA Tab */}
                <TabsContent value="chunk-qa" className="mt-0">
                  {qaPending ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <Card key={i} className="bg-card border border-border rounded-xl">
                          <CardContent className="p-5 space-y-3">
                            <Skeleton className="h-4 w-3/4" />
                            <Skeleton className="h-3 w-full" />
                            <Skeleton className="h-3 w-2/3" />
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : qaData && qaData.length > 0 ? (
                    <>
                      <div className="flex items-center gap-4 px-5 py-2.5 bg-card border border-border rounded-xl mb-4">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Layers className="size-3.5" />
                          <span className="font-medium text-foreground">{qaData.length}</span> chunks
                        </div>
                        <div className="w-px h-4 bg-border" />
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MessageSquare className="size-3.5" />
                          <span className="font-medium text-foreground">
                            {qaData.reduce((total, chunk) => total + chunk.qas.length, 0)}
                          </span> Q&As
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {qaData.map((chunk, idx) => (
                        <Card
                          key={idx}
                          className="bg-card border border-border rounded-xl hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer group"
                          onClick={() => {
                            setSelectedChunk(chunk);
                            setIsQaSheetOpen(true);
                          }}
                        >
                          <CardContent className="p-5 space-y-3">
                            <div className="flex items-center justify-between">
                              <Badge variant="secondary" className="rounded-md text-[9px] font-semibold uppercase px-2 py-0.5">
                                {chunk.chunk_infor.type}
                              </Badge>
                              <span className="text-[10px] text-muted-foreground font-mono">{chunk.chunk_infor.tokens_count} tokens</span>
                            </div>
                            <h4 className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors">
                              {chunk.chunk_infor.title || "No title"}
                            </h4>
                            <p className="text-xs text-muted-foreground line-clamp-3">
                              {chunk.chunk_infor.content}
                            </p>
                            <div className="flex items-center gap-1.5 pt-1">
                              <span className="text-[10px] font-mono text-muted-foreground/60">#{idx + 1}</span>
                              <span className="text-muted-foreground/30">·</span>
                              <MessageSquare className="size-3 text-muted-foreground" />
                              <span className="text-xs text-muted-foreground">{chunk.qas.length} Q&As</span>
                              {chunk.chunk_infor.table_chunks && chunk.chunk_infor.table_chunks.length > 0 && (
                                <>
                                  <span className="text-muted-foreground/30">·</span>
                                  <Badge variant="secondary" className="rounded-md text-[9px] font-semibold px-1.5 py-0">
                                    {chunk.chunk_infor.table_chunks.length} {chunk.chunk_infor.table_chunks.length === 1 ? "table" : "tables"}
                                  </Badge>
                                </>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <Layers className="size-10 text-muted-foreground mb-3 opacity-30" />
                      <p className="text-sm text-muted-foreground">No chunk Q&A data available</p>
                    </div>
                  )}
                </TabsContent>

                {/* Log OCR Tab */}
                <TabsContent value="log-ocr" className="mt-0">
                  <LogTable logs={ocrLogs} isPending={ocrLogsPending} />
                </TabsContent>

                {/* Log QA Tab */}
                <TabsContent value="log-qa" className="mt-0">
                  <LogTable logs={genQaLogs} isPending={genQaLogsPending} />
                </TabsContent>

                {/* Original File Tab */}
                <TabsContent value="original" className="mt-0">
                  <div className="bg-card border border-border rounded-xl overflow-hidden">
                    <div className="px-5 py-3 border-b border-border bg-muted/50">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <Eye className="size-4 text-muted-foreground" /> Original Document
                      </h3>
                    </div>
                    <div className="p-0">
                      {originalPending ? (
                        <div className="flex items-center justify-center py-32">
                          <Loader2 className="size-6 animate-spin text-muted-foreground" />
                        </div>
                      ) : originalUrl ? (
                        <iframe
                          src={originalUrl}
                          className="w-full h-[700px] border-0"
                          title="Original document"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                          <Eye className="size-10 text-muted-foreground mb-3 opacity-30" />
                          <p className="text-sm text-muted-foreground">Unable to load original document</p>
                        </div>
                      )}
                    </div>
                  </div>
                </TabsContent>

                {/* Extraction Tab */}
                <TabsContent value="extraction" className="mt-0">
                  <ExtractionTab documentId={documentId} datasetId={datasetId} />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Chunk QA Modal */}
      <Dialog open={isQaSheetOpen} onOpenChange={setIsQaSheetOpen}>
        <DialogContent showCloseButton={false} className="max-w-[95vw] sm:max-w-[95vw] md:max-w-[95vw] lg:max-w-[95vw] max-h-[90vh] w-full h-[90vh] p-0 gap-0 flex flex-col bg-background rounded-xl">
          {/* Header */}
          <DialogHeader className="flex flex-row items-center justify-between shrink-0 px-6 py-4 border-b border-border">
            <div className="flex flex-col gap-1 min-w-0">
              <DialogTitle className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Chunk Q&A
              </DialogTitle>
              <p className="text-sm font-medium truncate">
                {selectedChunk?.chunk_infor.title || "No title"}
              </p>
            </div>
            <Button variant="ghost" size="icon" className="rounded-lg size-8 bg-muted shrink-0" onClick={() => setIsQaSheetOpen(false)}>
              <X className="size-4" />
            </Button>
          </DialogHeader>

          {/* Tab-based: Chunk + Tables with inline Q&A */}
          <Tabs defaultValue="chunk" className="flex flex-col flex-1 min-h-0">
            <div className="flex items-center justify-between px-6 py-2 border-b border-border bg-muted/50 shrink-0">
              <TabsList className="h-8">
                <TabsTrigger value="chunk" className="text-[10px] font-semibold px-3 h-6 data-[state=active]:bg-background rounded-md">
                  {selectedChunk?.chunk_infor.type || "Chunk"}
                </TabsTrigger>
                {selectedChunk?.chunk_infor.table_chunks?.map((t, tIdx) => (
                  <TabsTrigger key={tIdx} value={`table-${tIdx}`} className="text-[10px] font-semibold px-3 h-6 data-[state=active]:bg-background rounded-md max-w-[160px] truncate">
                    {t.title ? (t.title.length > 20 ? t.title.slice(0, 20) + "…" : t.title) : `Table ${tIdx + 1}`}
                  </TabsTrigger>
                ))}
              </TabsList>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowRawChunk((v) => !v)}
                className="rounded-lg h-7 text-[10px] font-semibold uppercase gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <FileCode2 className="size-3" />
                {showRawChunk ? "Rendered" : "Raw"}
              </Button>
            </div>

            {/* Chunk Tab */}
            <TabsContent value="chunk" className="flex-1 min-h-0 flex flex-col mt-0 overflow-hidden">
              <div className="flex flex-1 min-h-0">
                <div className="flex flex-col flex-1 min-w-0 border-r border-border">
                  <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-muted/50 shrink-0">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="secondary" className="rounded-md text-[9px] font-semibold uppercase px-2 py-0.5">
                        {selectedChunk?.chunk_infor.type}
                      </Badge>
                      <span className="font-mono">{selectedChunk?.chunk_infor.tokens_count} tokens</span>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-6">
                    {selectedChunk?.chunk_infor.tittle_hirarchy && (
                      <p className="text-xs text-muted-foreground mb-4">{selectedChunk.chunk_infor.tittle_hirarchy}</p>
                    )}
                    {selectedChunk && (showRawChunk ? (
                      <pre className="text-xs leading-relaxed text-foreground/80 font-mono whitespace-pre-wrap break-words bg-muted/30 p-4 rounded-lg overflow-x-auto">
                        {selectedChunk.chunk_infor.content}
                      </pre>
                    ) : (
                      <div className="prose-markdown text-sm leading-relaxed">
                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSanitize]} components={{ img: ({ src, alt, ...props }) => !src ? null : <img src={src} alt={alt} className="max-w-full h-auto rounded-lg my-2" {...props} /> }}>
                          {selectedChunk.chunk_infor.content || ""}
                        </ReactMarkdown>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col flex-1 min-w-0">
                  <div className="px-6 py-3 border-b border-border bg-muted/50 shrink-0">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Questions & Answers ({selectedChunk?.qas.length ?? 0})
                    </h4>
                  </div>
                  <div className="flex-1 overflow-y-auto p-6 space-y-3">
                    {selectedChunk?.qas.map((qa, idx) => {
                      const isTable = qa.qa_type === "table";
                      return (
                        <div key={idx} className={cn("rounded-lg p-4 space-y-2 border-l-2", isTable ? "bg-chart-5/5 border-chart-5" : "bg-chart-2/5 border-chart-2")}>
                          <div className="flex items-start gap-2">
                            <span className="text-[10px] font-bold text-primary uppercase mt-0.5 shrink-0">Q{idx + 1}</span>
                            <div className="flex items-center gap-2 min-w-0">
                              <p className="text-sm font-medium">{qa.question}</p>
                              <Badge className={cn("rounded-md text-[9px] font-semibold px-1.5 py-0 shrink-0 uppercase", isTable ? "bg-chart-5/10 text-chart-5 hover:bg-chart-5/10" : "bg-chart-2/10 text-chart-2 hover:bg-chart-2/10")}>
                                {qa.qa_type || "text"}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-[10px] font-bold text-chart-3 uppercase mt-0.5 shrink-0">A</span>
                            <p className="text-sm text-muted-foreground leading-relaxed">{qa.answer}</p>
                          </div>
                          {qa.category && (
                            <Badge variant="secondary" className="rounded-md text-[9px] font-semibold px-2 py-0.5">
                              {qa.category}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Table Tabs */}
            {selectedChunk?.chunk_infor.table_chunks?.map((table, tIdx) => (
              <TabsContent key={tIdx} value={`table-${tIdx}`} className="flex-1 min-h-0 flex flex-col mt-0 overflow-hidden">
                <div className="flex items-center justify-between px-6 py-3 border-b border-border bg-muted/50 shrink-0 gap-3">
                  <h4 className="text-sm font-medium truncate min-w-0">
                    {table.title || `Table ${tIdx + 1}`}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                    <Badge variant="secondary" className="rounded-md text-[9px] font-semibold uppercase px-2 py-0.5">Table</Badge>
                    <span className="font-mono">{table.tokens_count} tokens</span>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-6">
                  {table.tittle_hirarchy && (
                    <p className="text-xs text-muted-foreground mb-4">{table.tittle_hirarchy}</p>
                  )}
                  {showRawChunk ? (
                    <pre className="text-xs leading-relaxed text-foreground/80 font-mono whitespace-pre-wrap break-words bg-muted/30 p-4 rounded-lg overflow-x-auto">
                      {table.content}
                    </pre>
                  ) : (
                    <div className="prose-markdown text-sm leading-relaxed">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSanitize]} components={{ img: ({ src, alt, ...props }) => !src ? null : <img src={src} alt={alt} className="max-w-full h-auto rounded-lg my-2" {...props} /> }}>
                        {table.content || ""}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </DialogContent>
      </Dialog>
    </div>
  );
}
