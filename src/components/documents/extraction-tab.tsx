"use client";

import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  FileJson,
  Pencil,
  Save,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { documentService } from "@/lib/services/documents";
import { userService } from "@/lib/services/user";
import { templateService } from "@/lib/services/template";
import { getApiErrorMessage } from "@/lib/services/admin";
import { JsonSchemaForm, parseMetadataValues, serializeValues, parseSchema, getInitialValues } from "./json-schema-form";

interface ExtractionTabProps {
  documentId: string;
  datasetId: string;
}

export function ExtractionTab({ documentId, datasetId }: ExtractionTabProps) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [editValues, setEditValues] = useState<Record<string, string>>({});
  const [editExtracted, setEditExtracted] = useState(false);
  const [error, setError] = useState("");

  const { data: docMeta, isPending: metaPending } = useQuery({
    queryKey: ["document", documentId, "metadata"],
    queryFn: () => documentService.getMetadata(documentId),
  });

  const { data: dataset, isPending: dsPending } = useQuery({
    queryKey: ["user", "dataset", datasetId],
    queryFn: () => userService.getMyDatasetById(datasetId),
  });

  const templateId = dataset?.templateMetadataId;

  const { data: template, isPending: tmplPending } = useQuery({
    queryKey: ["template", templateId],
    queryFn: () => templateService.getTemplate(templateId!),
    enabled: !!templateId,
  });

  const schema = useMemo(() => template?.jsonSchema ? parseSchema(template.jsonSchema) : null, [template]);

  const initialValues = useMemo(() => {
    if (!docMeta && schema) return getInitialValues(schema);
    if (docMeta && schema) return parseMetadataValues(docMeta.metadataContent, schema);
    return {};
  }, [docMeta, schema]);

  const currentValues = isEditing ? editValues : initialValues;
  const isExtracted = isEditing ? editExtracted : (docMeta?.isMetadataExtracted ?? false);

  const updateMutation = useMutation({
    mutationFn: (data: { metadataContent: string; isExtracted: boolean }) =>
      documentService.updateMetadata(documentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["document", documentId, "metadata"] });
      setIsEditing(false);
      setError("");
    },
    onError: (err) => setError(getApiErrorMessage(err)),
  });

  const handleEdit = useCallback(() => {
    setEditValues({ ...initialValues });
    setEditExtracted(docMeta?.isMetadataExtracted ?? false);
    setIsEditing(true);
    setError("");
  }, [initialValues, docMeta]);

  const handleCancel = useCallback(() => {
    setIsEditing(false);
    setEditValues({});
    setError("");
  }, []);

  const handleSave = useCallback(() => {
    if (!template?.jsonSchema) return;
    const metadataContent = serializeValues(editValues, parseSchema(template.jsonSchema)!);
    updateMutation.mutate({ metadataContent, isExtracted: editExtracted });
  }, [editValues, editExtracted, template, updateMutation]);

  const handleValueChange = useCallback((key: string, value: string) => {
    setEditValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const isLoading = metaPending || dsPending || tmplPending;

  if (isLoading) {
    return (
      <Card className="bg-card border border-border rounded-xl">
        <CardContent className="p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-lg" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (!templateId || !template) {
    return (
      <Card className="bg-card border border-border rounded-xl">
        <CardContent className="p-5">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <FileJson className="size-10 text-muted-foreground mb-3 opacity-30" />
            <p className="text-sm text-muted-foreground">No template assigned to this dataset.</p>
            <p className="text-xs text-muted-foreground/60 mt-1">A template is required for metadata extraction.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!schema) {
    return (
      <Card className="bg-card border border-border rounded-xl">
        <CardContent className="p-5">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="size-10 text-destructive mb-3 opacity-50" />
            <p className="text-sm text-destructive">Invalid JSON Schema in template.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="bg-card border border-border rounded-xl">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="rounded-md text-[10px] font-semibold uppercase">
                  {template.name}
                </Badge>
                {isExtracted ? (
                  <Badge className="rounded-md text-[10px] font-semibold bg-chart-3/10 text-chart-3 hover:bg-chart-3/10">
                    <CheckCircle2 className="size-3 mr-0.5" /> Extracted
                  </Badge>
                ) : (
                  <Badge variant="outline" className="rounded-md text-[10px] font-semibold text-muted-foreground">
                    Not extracted
                  </Badge>
                )}
              </div>
              {template.description && (
                <p className="text-xs text-muted-foreground">{template.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancel}
                    className="rounded-lg h-8 text-xs gap-1"
                    disabled={updateMutation.isPending}
                  >
                    <X className="size-3" /> Cancel
                  </Button>
                  <Button
                    onClick={handleSave}
                    size="sm"
                    disabled={updateMutation.isPending}
                    className="rounded-lg h-8 text-xs gap-1"
                  >
                    {updateMutation.isPending ? (
                      <><Loader2 className="size-3 animate-spin" /> Saving...</>
                    ) : (
                      <><Save className="size-3" /> Save</>
                    )}
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleEdit}
                  className="rounded-lg h-8 text-xs gap-1"
                >
                  <Pencil className="size-3" /> Edit
                </Button>
              )}
            </div>
          </div>

          {/* Extracted toggle */}
          {isEditing && (
            <div className="flex items-center justify-between py-3 px-4 bg-muted/50 rounded-lg mb-4 border border-border">
              <div className="space-y-0.5">
                <Label className="text-xs font-medium">Mark as extracted</Label>
                <p className="text-[10px] text-muted-foreground">
                  Toggle to indicate metadata has been reviewed and approved.
                </p>
              </div>
              <Switch
                checked={editExtracted}
                onCheckedChange={setEditExtracted}
              />
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive text-xs rounded-lg mb-4">
              <AlertCircle className="size-3.5 shrink-0" />
              {error}
            </div>
          )}

          {/* Form */}
          {isEditing ? (
            <JsonSchemaForm
              jsonSchema={template.jsonSchema}
              metadataContent={null}
              values={editValues}
              onChange={handleValueChange}
              readOnly={false}
            />
          ) : currentValues && Object.keys(currentValues).length > 0 ? (
            <JsonSchemaForm
              jsonSchema={template.jsonSchema}
              metadataContent={null}
              values={currentValues}
              onChange={() => {}}
              readOnly={true}
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <FileJson className="size-8 text-muted-foreground mb-2 opacity-30" />
              <p className="text-sm text-muted-foreground">No metadata extracted yet.</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Click "Edit" to manually enter metadata.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
