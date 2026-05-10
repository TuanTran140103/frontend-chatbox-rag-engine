"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  LayoutGrid,
  Database,
  ChevronLeft,
  Menu,
  Plus,
  MoreHorizontal,
  Folder,
  File,
  Pencil,
  Trash2,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { UserProfile } from "@/components/auth/user-profile";
import { OcrModelSelector } from "@/components/ocr-model-selector";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { templateService } from "@/lib/services/template";
import { userService } from "@/lib/services/user";
import { getApiErrorMessage } from "@/lib/services/admin";
import type { UserDatasetDto, PaginatedUserDatasetsResponse } from "@/lib/types/user";

export default function DatasetsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ouId = searchParams.get("ouId");
  const queryClient = useQueryClient();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [createOuId, setCreateOuId] = useState("__none__");
  const [createPublic, setCreatePublic] = useState(false);
  const [createTemplateId, setCreateTemplateId] = useState("");
  const [createError, setCreateError] = useState("");

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingDataset, setEditingDataset] = useState<{ id: string; name: string; description?: string; isPublicToUnit: boolean; templateMetadataId?: string | null } | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPublic, setEditPublic] = useState(false);
  const [editHasTemplate, setEditHasTemplate] = useState(false);
  const [editTemplateName, setEditTemplateName] = useState("");
  const [editTemplateId, setEditTemplateId] = useState("");
  const [editError, setEditError] = useState("");

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const { data: datasets, isPending } = useQuery({
    queryKey: ["user", "datasets"],
    queryFn: () => userService.getMyDatasets(1, 100),
  });

  const { data: userOus } = useQuery({
    queryKey: ["user", "my-ous"],
    queryFn: userService.getMyOUs,
  });

  const { data: templates } = useQuery({
    queryKey: ["templates"],
    queryFn: () => templateService.getTemplates(),
  });

  const filteredDatasets = useMemo(() => {
    if (!datasets?.items) return [];
    if (!ouId) return datasets.items;
    return datasets.items.filter((ds) => ds.ouId === ouId);
  }, [datasets, ouId]);

  const ouName = filteredDatasets.length > 0
    ? filteredDatasets[0].ouName
    : null;

  const createMutation = useMutation({
    mutationFn: (data: { name: string; description?: string; ouId?: string | null; isPublicToUnit?: boolean; templateMetadataId: string }) =>
      userService.createMyDataset(data),
    onMutate: async (newData) => {
      await queryClient.cancelQueries({ queryKey: ["user", "datasets"] });
      const previous = queryClient.getQueryData<PaginatedUserDatasetsResponse>(["user", "datasets"]);

      const tempDataset: UserDatasetDto = {
        id: `temp-${Date.now()}`,
        name: newData.name,
        ouName: userOus?.find((o) => o.ouId === newData.ouId)?.ouName ?? null,
        ouId: newData.ouId ?? null,
        itemCount: 0,
        documentCount: 0,
        isPublicToUnit: newData.isPublicToUnit ?? false,
        templateMetadataId: newData.templateMetadataId,
        templateMetadataName: templates?.find((t) => t.id === newData.templateMetadataId)?.name ?? null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      queryClient.setQueryData<PaginatedUserDatasetsResponse>(["user", "datasets"], (old) => {
        if (!old) return old;
        return { ...old, items: [tempDataset, ...old.items] };
      });

      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["user", "datasets"], context.previous);
      }
      setCreateError(getApiErrorMessage(_err));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["user", "datasets"] });
    },
    onSuccess: () => {
      setIsCreateOpen(false);
      setCreateName("");
      setCreateDesc("");
      setCreateOuId("__none__");
      setCreateTemplateId("");
      setCreatePublic(false);
      setCreateError("");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name?: string; description?: string; isPublicToUnit?: boolean } }) =>
      userService.updateMyDataset(id, data),
      onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user", "datasets"] });
      setIsEditOpen(false);
      setEditingDataset(null);
      setEditHasTemplate(false);
      setEditTemplateName("");
      setEditTemplateId("");
      setEditError("");
    },
    onError: (err) => setEditError(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => userService.deleteMyDataset(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["user", "datasets"] });
      const previous = queryClient.getQueryData<PaginatedUserDatasetsResponse>(["user", "datasets"]);

      queryClient.setQueryData<PaginatedUserDatasetsResponse>(["user", "datasets"], (old) => {
        if (!old) return old;
        return { ...old, items: old.items.filter((ds) => ds.id !== id) };
      });

      return { previous };
    },
    onError: (_err, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["user", "datasets"], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["user", "datasets"] });
    },
  });

  const handleCreate = () => {
    if (!createName.trim() || !createTemplateId) return;
    setCreateError("");
    createMutation.mutate({
      name: createName.trim(),
      description: createDesc.trim() || undefined,
      ouId: createOuId && createOuId !== "__none__" ? createOuId : null,
      isPublicToUnit: createPublic || undefined,
      templateMetadataId: createTemplateId,
    });
  };

  const handleEdit = async (ds: UserDatasetDto) => {
    setEditError("");
    try {
      const detail = await userService.getMyDatasetById(ds.id);
      setEditingDataset({
        id: ds.id,
        name: ds.name,
        description: detail.description,
        isPublicToUnit: ds.isPublicToUnit,
        templateMetadataId: detail.templateMetadataId,
      });
      setEditName(ds.name);
      setEditDesc(detail.description || "");
      setEditPublic(ds.isPublicToUnit);
      setEditHasTemplate(!!detail.templateMetadataId);
      setEditTemplateName(detail.templateMetadataName || "");
      setEditTemplateId("");
      setIsEditOpen(true);
    } catch (err) {
      setEditError(getApiErrorMessage(err));
    }
  };

  const handleEditSave = () => {
    if (!editName.trim() || !editingDataset) return;
    setEditError("");
    const data: { name?: string; description?: string; isPublicToUnit?: boolean; templateMetadataId?: string } = {
      name: editName.trim(),
      description: editDesc.trim() || undefined,
      isPublicToUnit: editPublic,
    };
    if (!editHasTemplate && editTemplateId) {
      data.templateMetadataId = editTemplateId;
    }
    updateMutation.mutate({
      id: editingDataset.id,
      data,
    });
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        setDeleteTarget(null);
        setIsDeleteOpen(false);
      },
    });
  };

  return (
    <div className="flex h-screen bg-background text-foreground font-sans overflow-hidden">
      <aside
        className={cn(
          "bg-surface-container-lowest border-r border-border z-20 flex flex-col py-6 transition-all duration-300",
          isSidebarCollapsed ? "w-20 px-3" : "w-64 px-4"
        )}
      >
        <div
          className={cn(
            "flex items-center mb-8 px-2",
            isSidebarCollapsed ? "justify-center" : "justify-between"
          )}
        >
          {!isSidebarCollapsed && (
            <div className="flex flex-col gap-0.5">
              <h1 className="text-lg font-bold tracking-tight">Cognitive</h1>
              <p className="text-[9px] font-bold tracking-[0.2em] text-primary uppercase">
                Datasets
              </p>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="rounded-lg h-8 w-8 text-muted-foreground hover:bg-muted"
          >
            {isSidebarCollapsed ? <Menu className="size-4" /> : <ChevronLeft className="size-4" />}
          </Button>
        </div>

        <nav className="flex flex-col gap-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <LayoutGrid className="size-4 shrink-0" />
            {!isSidebarCollapsed && <span>Dashboard</span>}
          </Link>
          <Link
            href="/datasets"
            className={`flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-medium transition-colors ${
              !ouId
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Database className="size-4 shrink-0" />
            {!isSidebarCollapsed && <span>Datasets</span>}
          </Link>
          <Link
            href="/trash"
            className="flex items-center gap-3 px-3 h-9 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <Trash2 className="size-4 shrink-0" />
            {!isSidebarCollapsed && <span>Trash</span>}
          </Link>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-background shrink-0">
          <div className="flex items-center gap-2">
            {ouId && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push("/dashboard")}
                className="rounded-lg h-8 w-8 shrink-0"
              >
                <ChevronLeft className="size-4" />
              </Button>
            )}
            <Breadcrumb>
              <BreadcrumbList>
                {ouId ? (
                  <>
                    <BreadcrumbItem>
                      <BreadcrumbLink asChild className="text-sm">
                        <Link href="/dashboard">Dashboard</Link>
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    {ouName && (
                      <BreadcrumbItem>
                        <BreadcrumbLink className="font-semibold text-sm">{ouName}</BreadcrumbLink>
                      </BreadcrumbItem>
                    )}
                  </>
                ) : (
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild className="font-semibold text-sm">
                      <Link href="/datasets">Datasets</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                )}
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex-1 max-w-md relative mx-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search datasets..."
              className="pl-10 bg-muted border-none rounded-lg h-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="bg-primary hover:bg-primary/90 text-white rounded-lg gap-1.5 font-medium px-4 h-9 text-xs"
            >
              <Plus className="size-3.5" /> New Dataset
            </Button>
            <OcrModelSelector />
            <UserProfile showName={false} />
          </div>
        </header>

        <ScrollArea className="flex-1 min-h-0">
          <div className="p-6">
            <div className="space-y-6">
              <div className="flex justify-between items-end">
                <div className="space-y-1">
                  <h2 className="text-2xl font-bold tracking-tight">
                    {ouId && ouName ? ouName : "Datasets"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {ouId
                      ? `Datasets belonging to this organizational unit.`
                      : "All datasets you have access to."}
                  </p>
                </div>
              </div>

              {userOus && userOus.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => router.push("/datasets")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      !ouId
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    All
                  </button>
                  {userOus.map((ou) => (
                    <button
                      key={ou.ouId}
                      onClick={() => router.push(`/datasets?ouId=${ou.ouId}`)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        ouId === ou.ouId
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      }`}
                    >
                      {ou.ouName}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {isPending ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i} className="bg-card border border-border rounded-xl">
                      <CardContent className="p-5">
                        <Skeleton className="size-10 rounded-lg mb-4" />
                        <Skeleton className="h-5 w-3/4 mb-2" />
                        <Skeleton className="h-4 w-full mb-3" />
                        <div className="flex gap-3">
                          <Skeleton className="h-3 w-14" />
                          <Skeleton className="h-3 w-14" />
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : filteredDatasets.length > 0 ? (
                  filteredDatasets.map((ds) => (
                    <Card
                      key={ds.id}
                      className="bg-card border border-border rounded-xl hover:bg-muted/50 transition-colors cursor-pointer group"
                      onClick={() => router.push(`/datasets/${ds.id}`)}
                    >
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between mb-4">
                          <div className="size-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Database className="size-5 text-primary" />
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreHorizontal className="size-3.5" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48 rounded-lg p-1.5">
                              <DropdownMenuItem
                                className="rounded-md gap-2.5 text-xs cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEdit(ds);
                                }}
                              >
                                <Pencil className="size-3.5" /> Edit Dataset
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="rounded-md gap-2.5 text-xs text-destructive cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteTarget({ id: ds.id, name: ds.name });
                                  setIsDeleteOpen(true);
                                }}
                              >
                                <Trash2 className="size-3.5" /> Delete Dataset
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        <h3 className="font-semibold text-sm mb-1">{ds.name}</h3>
                        {ds.ouName && (
                          <p className="text-xs text-muted-foreground mb-1">{ds.ouName}</p>
                        )}
                        <div className="flex items-center gap-3 text-[10px] font-medium text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Folder className="size-3" />
                            {ds.itemCount} items
                          </span>
                          <span className="flex items-center gap-1">
                            <File className="size-3" />
                            {ds.documentCount} docs
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                ) : (
                  <div className="col-span-full flex items-center justify-center py-16 text-sm text-muted-foreground">
                    {ouId
                      ? "No datasets found for this organizational unit."
                      : "No datasets yet. Create your first dataset to get started."}
                  </div>
                )}
              </div>
            </div>
          </div>
        </ScrollArea>
      </div>

      {/* Create Dataset Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Create New Dataset</DialogTitle>
            <DialogDescription className="text-sm">
              A dataset is a collection of folders and documents for organizing your intelligence assets.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Dataset Name</label>
              <Input
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g., Financial Reports 2024"
                className="rounded-lg h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Description (optional)</label>
              <Input
                value={createDesc}
                onChange={(e) => setCreateDesc(e.target.value)}
                placeholder="Brief description of this dataset"
                className="rounded-lg h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Template <span className="text-destructive">*</span>
              </label>
              <Select value={createTemplateId} onValueChange={setCreateTemplateId}>
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Select a template..." />
                </SelectTrigger>
                <SelectContent>
                  {templates?.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {templates && templates.length === 0 && (
                <p className="text-[10px] text-destructive">No templates available. Contact an admin to create one.</p>
              )}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Org Unit (optional)</label>
              <Select value={createOuId} onValueChange={setCreateOuId}>
                <SelectTrigger className="rounded-lg h-9">
                  <SelectValue placeholder="Personal (no OU)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Personal (no OU)</SelectItem>
                  {userOus?.map((ou) => (
                    <SelectItem key={ou.ouId} value={ou.ouId}>
                      {ou.ouName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={createPublic}
                onCheckedChange={(checked) => setCreatePublic(!!checked)}
              />
              Public to org unit
            </label>
            {createError && (
              <p className="text-xs text-destructive text-center">{createError}</p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCreateOpen(false)}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              size="sm"
              disabled={!createName.trim() || !createTemplateId || createMutation.isPending}
              className="rounded-lg"
            >
              {createMutation.isPending ? "Creating..." : "Create Dataset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dataset Dialog */}
      <Dialog open={isEditOpen} onOpenChange={(open) => { if (!open) { setIsEditOpen(false); setEditingDataset(null); setEditHasTemplate(false); setEditTemplateName(""); setEditTemplateId(""); setEditError(""); } }}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Edit Dataset</DialogTitle>
            <DialogDescription className="text-sm">
              Update the name, description, or visibility settings.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Dataset Name</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Dataset name"
                className="rounded-lg h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Description</label>
              <Input
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Brief description"
                className="rounded-lg h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Template
                {!editHasTemplate && <span className="text-destructive"> *</span>}
              </label>
              {editHasTemplate ? (
                <div className="flex items-center h-9 px-3 rounded-lg bg-muted/50 border border-border text-sm text-muted-foreground">
                  {editTemplateName || "Unknown template"}
                </div>
              ) : (
                <Select value={editTemplateId} onValueChange={setEditTemplateId}>
                  <SelectTrigger className="rounded-lg h-9">
                    <SelectValue placeholder="Select a template..." />
                  </SelectTrigger>
                  <SelectContent>
                    {templates?.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {!editHasTemplate && templates && templates.length === 0 && (
                <p className="text-[10px] text-destructive">No templates available. Contact an admin to create one.</p>
              )}
              {editHasTemplate && (
                <p className="text-[10px] text-muted-foreground">Template cannot be changed once assigned.</p>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={editPublic}
                onCheckedChange={(checked) => setEditPublic(!!checked)}
              />
              Public to org unit
            </label>
            {editError && (
              <p className="text-xs text-destructive text-center">{editError}</p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setIsEditOpen(false); setEditingDataset(null); setEditHasTemplate(false); setEditTemplateName(""); setEditTemplateId(""); setEditError(""); }}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              onClick={handleEditSave}
              size="sm"
              disabled={!editName.trim() || updateMutation.isPending}
              className="rounded-lg"
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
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
              onClick={() => setIsDeleteOpen(false)}
              className="rounded-lg"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteConfirm}
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              className="rounded-lg"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete Dataset"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
