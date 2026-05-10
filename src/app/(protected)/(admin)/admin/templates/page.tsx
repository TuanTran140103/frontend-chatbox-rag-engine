"use client";

import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileJson,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Upload,
  X,
  GripVertical,
  Check,
  AlertCircle,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { templateService } from "@/lib/services/template";
import { getApiErrorMessage } from "@/lib/services/admin";
import type { TemplateMetadataDetailDto, TemplateMetadataDto } from "@/lib/types/template";

interface SchemaField {
  key: string;
  title: string;
  type: "string" | "number" | "integer" | "boolean";
  required: boolean;
  enumValues: string;
  format: string;
  description: string;
}

function buildSchemaFromFields(fields: SchemaField[]): string {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  for (const f of fields) {
    if (!f.key) continue;
    const prop: Record<string, unknown> = {
      type: f.type,
      title: f.title || f.key,
    };
    if (f.description) prop.description = f.description;
    if (f.format) prop.format = f.format;
    if (f.enumValues.trim()) {
      prop.enum = f.enumValues.split(",").map((s) => s.trim()).filter(Boolean);
    }
    properties[f.key] = prop;
    if (f.required) required.push(f.key);
  }

  const schema: Record<string, unknown> = {
    type: "object",
    title: "Form",
    properties,
    additionalProperties: false,
  };
  if (required.length > 0) schema.required = required;

  return JSON.stringify(schema, null, 2);
}

function parseSchemaToFields(schemaStr: string): SchemaField[] {
  try {
    const schema = JSON.parse(schemaStr);
    if (!schema.properties) return [];
    const fields: SchemaField[] = [];
    const required = new Set<string>(schema.required || []);
    for (const [key, prop] of Object.entries(schema.properties)) {
      const p = prop as Record<string, unknown>;
      fields.push({
        key,
        title: (p.title as string) || "",
        type: (p.type as SchemaField["type"]) || "string",
        required: required.has(key),
        enumValues: Array.isArray(p.enum) ? (p.enum as string[]).join(", ") : "",
        format: (p.format as string) || "",
        description: (p.description as string) || "",
      });
    }
    return fields;
  } catch {
    return [];
  }
}

function FieldRow({
  field,
  index,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: {
  field: SchemaField;
  index: number;
  onChange: (index: number, field: SchemaField) => void;
  onRemove: (index: number) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  return (
    <Card className="border border-border rounded-lg">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <GripVertical className="size-3.5 text-muted-foreground shrink-0" />
            <span className="text-xs font-semibold text-muted-foreground uppercase shrink-0">Field #{index + 1}</span>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="size-6 rounded-md" disabled={isFirst} onClick={() => onMoveUp(index)}>
              <ArrowUp className="size-3" />
            </Button>
            <Button variant="ghost" size="icon" className="size-6 rounded-md" disabled={isLast} onClick={() => onMoveDown(index)}>
              <ArrowDown className="size-3" />
            </Button>
            <Button variant="ghost" size="icon" className="size-6 rounded-md text-destructive hover:text-destructive" onClick={() => onRemove(index)}>
              <X className="size-3" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[10px] font-semibold text-muted-foreground uppercase">Field Key</Label>
            <Input
              value={field.key}
              onChange={(e) => onChange(index, { ...field, key: e.target.value })}
              placeholder="e.g., reportTitle"
              className="h-8 text-xs rounded-lg font-mono"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[10px] font-semibold text-muted-foreground uppercase">Title</Label>
            <Input
              value={field.title}
              onChange={(e) => onChange(index, { ...field, title: e.target.value })}
              placeholder="Display label"
              className="h-8 text-xs rounded-lg"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label className="text-[10px] font-semibold text-muted-foreground uppercase">Type</Label>
            <Select
              value={field.type}
              onValueChange={(v) => onChange(index, { ...field, type: v as SchemaField["type"], format: v !== "string" ? "" : field.format, enumValues: v !== "string" ? "" : field.enumValues })}
            >
              <SelectTrigger className="h-8 text-xs rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="string">string</SelectItem>
                <SelectItem value="number">number</SelectItem>
                <SelectItem value="integer">integer</SelectItem>
                <SelectItem value="boolean">boolean</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {field.type === "string" && (
            <div className="space-y-1">
              <Label className="text-[10px] font-semibold text-muted-foreground uppercase">Format</Label>
              <Select
                value={field.format}
                onValueChange={(v) => onChange(index, { ...field, format: v })}
              >
                <SelectTrigger className="h-8 text-xs rounded-lg">
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None</SelectItem>
                  <SelectItem value="date">date</SelectItem>
                  <SelectItem value="email">email</SelectItem>
                  <SelectItem value="uri">uri</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-1 flex items-end pb-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={field.required}
                onCheckedChange={(v) => onChange(index, { ...field, required: !!v })}
              />
              <span className="text-xs font-medium">Required</span>
            </label>
          </div>
        </div>

        {field.type === "string" && (
          <div className="space-y-1">
            <Label className="text-[10px] font-semibold text-muted-foreground uppercase">Enum values (comma-separated, for dropdown)</Label>
            <Input
              value={field.enumValues}
              onChange={(e) => onChange(index, { ...field, enumValues: e.target.value })}
              placeholder="IT, HR, Finance, Operation"
              className="h-8 text-xs rounded-lg"
            />
          </div>
        )}

        <div className="space-y-1">
          <Label className="text-[10px] font-semibold text-muted-foreground uppercase">Description</Label>
          <Input
            value={field.description}
            onChange={(e) => onChange(index, { ...field, description: e.target.value })}
            placeholder="Helper text for this field"
            className="h-8 text-xs rounded-lg"
          />
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminTemplatesPage() {
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formJsonSchema, setFormJsonSchema] = useState("");
  const [formError, setFormError] = useState("");
  const [mode, setMode] = useState<"builder" | "json">("builder");
  const [fields, setFields] = useState<SchemaField[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: templates, isPending } = useQuery({
    queryKey: ["admin", "templates"],
    queryFn: () => templateService.getTemplates(),
  });

  const createMutation = useMutation({
    mutationFn: (data: { name: string; description?: string; jsonSchema: string }) =>
      templateService.createTemplate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "templates"] });
      closeDialog();
    },
    onError: (err) => setFormError(getApiErrorMessage(err)),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name?: string; description?: string; jsonSchema?: string } }) =>
      templateService.updateTemplate(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "templates"] });
      closeDialog();
    },
    onError: (err) => setFormError(getApiErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => templateService.deleteTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "templates"] });
      setConfirmDelete(null);
    },
    onError: (err) => setFormError(getApiErrorMessage(err)),
  });

  function openCreateDialog() {
    setEditingId(null);
    setFormName("");
    setFormDesc("");
    setFormJsonSchema(JSON.stringify({
      type: "object",
      title: "Form",
      properties: {},
      additionalProperties: false,
    }, null, 2));
    setFields([]);
    setFormError("");
    setMode("builder");
    setIsDialogOpen(true);
  }

  async function openEditDialog(template: TemplateMetadataDto) {
    setEditingId(template.id);
    setFormName(template.name);
    setFormDesc(template.description || "");
    setFormError("");
    setMode("builder");
    try {
      const detail = await templateService.getTemplate(template.id);
      setFormJsonSchema(detail.jsonSchema);
      const parsed = parseSchemaToFields(detail.jsonSchema);
      setFields(parsed);
    } catch {
      setFormJsonSchema("{}");
      setFields([]);
    }
    setIsDialogOpen(true);
  }

  function closeDialog() {
    setIsDialogOpen(false);
    setEditingId(null);
    setFormName("");
    setFormDesc("");
    setFormJsonSchema("");
    setFields([]);
    setFormError("");
  }

  function getSchemaFromCurrentMode(): string {
    if (mode === "builder") {
      return buildSchemaFromFields(fields);
    }
    return formJsonSchema;
  }

  function handleSave() {
    if (!formName.trim()) {
      setFormError("Template name is required");
      return;
    }
    const schema = getSchemaFromCurrentMode();
    if (!schema || schema === "{}") {
      setFormError("JSON Schema is required. Add at least one field or provide valid JSON.");
      return;
    }
    setFormError("");

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        data: {
          name: formName.trim(),
          description: formDesc.trim() || undefined,
          jsonSchema: schema,
        },
      });
    } else {
      createMutation.mutate({
        name: formName.trim(),
        description: formDesc.trim() || undefined,
        jsonSchema: schema,
      });
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      try {
        const parsed = JSON.parse(content);
        const formatted = JSON.stringify(parsed, null, 2);
        setFormJsonSchema(formatted);
        const fd = parseSchemaToFields(formatted);
        setFields(fd);
        setMode("builder");
      } catch {
        setFormError("Invalid JSON file");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function addField() {
    setFields([...fields, { key: "", title: "", type: "string", required: false, enumValues: "", format: "", description: "" }]);
  }

  function updateField(index: number, field: SchemaField) {
    const updated = [...fields];
    updated[index] = field;
    setFields(updated);
  }

  function removeField(index: number) {
    setFields(fields.filter((_, i) => i !== index));
  }

  function moveField(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const updated = [...fields];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    setFields(updated);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight">Template Metadata</h2>
          <p className="text-sm text-muted-foreground">
            Define JSON schemas for metadata extraction. Each dataset uses a template to structure its document metadata.
          </p>
        </div>
        <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90 text-white rounded-lg gap-1.5 font-medium px-4 h-9 text-xs">
          <Plus className="size-3.5" /> New Template
        </Button>
      </div>

      {isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : templates && templates.length > 0 ? (
        <div className="border border-border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground h-9 px-5">Name</TableHead>
                <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground h-9 px-5">Description</TableHead>
                <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground h-9 px-5">Created</TableHead>
                <TableHead className="text-[10px] font-semibold uppercase text-muted-foreground h-9 px-5 w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {templates.map((t) => (
                <TableRow key={t.id} className="hover:bg-muted/50 transition-colors">
                  <TableCell className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="size-7 rounded-md bg-chart-5/10 flex items-center justify-center shrink-0">
                        <FileJson className="size-3.5 text-chart-5" />
                      </div>
                      <span className="text-sm font-medium">{t.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-5 py-3 text-sm text-muted-foreground max-w-xs truncate">
                    {t.description || <span className="text-muted-foreground/50 italic">No description</span>}
                  </TableCell>
                  <TableCell className="px-5 py-3 text-sm text-muted-foreground">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="px-5 py-3">
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="size-7 rounded-md" onClick={() => openEditDialog(t)}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 rounded-md text-destructive hover:text-destructive"
                        onClick={() => { setConfirmDelete(t.id); setFormError(""); }}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 text-center border border-border rounded-xl">
          <FileJson className="size-12 text-muted-foreground mb-3 opacity-30" />
          <p className="text-sm text-muted-foreground">No templates yet.</p>
          <p className="text-xs text-muted-foreground/60 mt-1">Create your first template to define metadata schemas.</p>
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) closeDialog(); }}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-0 !max-w-7xl max-h-[90vh] flex flex-col overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-border shrink-0">
            <DialogTitle className="text-lg font-bold">
              {editingId ? "Edit Template" : "Create Template"}
            </DialogTitle>
            <DialogDescription className="text-sm">
              {editingId ? "Update the template metadata schema." : "Define a new JSON schema template for metadata extraction."}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Template Name</Label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g., Financial Report Template"
                  className="rounded-lg h-9"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Description (optional)</Label>
                <Input
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Brief description"
                  className="rounded-lg h-9"
                />
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <div className="flex items-center justify-between mb-4">
                <Label className="text-xs font-semibold text-muted-foreground uppercase">JSON Schema</Label>
                <div className="flex items-center gap-2">
                  <div className="flex bg-muted rounded-lg p-0.5">
                    <button
                      onClick={() => setMode("builder")}
                      className={cn(
                        "px-3 py-1 text-[10px] font-semibold rounded-md transition-colors",
                        mode === "builder" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Field Builder
                    </button>
                    <button
                      onClick={() => setMode("json")}
                      className={cn(
                        "px-3 py-1 text-[10px] font-semibold rounded-md transition-colors",
                        mode === "json" ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      JSON Editor
                    </button>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg h-7 text-[10px] font-semibold gap-1"
                  >
                    <Upload className="size-3" /> Upload JSON
                  </Button>
                </div>
              </div>

              {mode === "builder" ? (
                <div className="space-y-3">
                  {fields.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground border border-dashed border-border rounded-lg">
                      No fields yet. Click "Add Field" to start building your schema.
                    </div>
                  ) : (
                    fields.map((field, idx) => (
                      <FieldRow
                        key={idx}
                        field={field}
                        index={idx}
                        onChange={updateField}
                        onRemove={removeField}
                        onMoveUp={(i) => moveField(i, -1)}
                        onMoveDown={(i) => moveField(i, 1)}
                        isFirst={idx === 0}
                        isLast={idx === fields.length - 1}
                      />
                    ))
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addField}
                    className="rounded-lg gap-1.5 text-xs w-full"
                  >
                    <Plus className="size-3" /> Add Field
                  </Button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Textarea
                    value={formJsonSchema}
                    onChange={(e) => setFormJsonSchema(e.target.value)}
                    placeholder='{"type":"object","properties":{...}}'
                    className="min-h-[250px] font-mono text-xs rounded-lg"
                  />
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] text-muted-foreground">
                      Paste or edit JSON Schema (draft 2020-12) directly.
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        const parsed = parseSchemaToFields(formJsonSchema);
                        if (parsed.length > 0) {
                          setFields(parsed);
                          setMode("builder");
                        } else {
                          setFormError("Could not parse any fields from the JSON schema");
                        }
                      }}
                      className="rounded-lg h-7 text-[10px] font-semibold gap-1"
                    >
                      <Check className="size-3" /> Parse to Fields
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {formError && (
              <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive text-xs rounded-lg">
                <AlertCircle className="size-3.5 shrink-0" />
                {formError}
              </div>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-border gap-2 shrink-0">
            <Button variant="outline" size="sm" onClick={closeDialog} className="rounded-lg">
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              size="sm"
              disabled={createMutation.isPending || updateMutation.isPending || !formName.trim()}
              className="rounded-lg"
            >
              {(createMutation.isPending || updateMutation.isPending) ? (
                <><Loader2 className="size-3.5 animate-spin mr-1" /> Saving...</>
              ) : (
                editingId ? "Update Template" : "Create Template"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!confirmDelete} onOpenChange={(open) => { if (!open) setConfirmDelete(null); }}>
        <DialogContent aria-describedby={undefined} className="rounded-xl p-6 max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Confirm Deletion</DialogTitle>
            <DialogDescription className="text-sm pt-1">
              Are you sure you want to delete this template? Datasets using this template will have their template reference removed.
            </DialogDescription>
          </DialogHeader>
          {formError && (
            <p className="text-xs text-destructive text-center">{formError}</p>
          )}
          <DialogFooter className="gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => setConfirmDelete(null)} className="rounded-lg">
              Cancel
            </Button>
            <Button
              onClick={() => confirmDelete && deleteMutation.mutate(confirmDelete)}
              variant="destructive"
              size="sm"
              disabled={deleteMutation.isPending}
              className="rounded-lg"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
