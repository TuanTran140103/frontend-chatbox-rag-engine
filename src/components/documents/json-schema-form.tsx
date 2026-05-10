"use client";

import { useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SchemaProperty {
  key: string;
  title: string;
  description: string;
  type: string;
  enum?: string[];
  format?: string;
  default?: unknown;
  required: boolean;
}

interface ParsedSchema {
  title: string;
  properties: SchemaProperty[];
}

function parseSchema(jsonSchema: string): ParsedSchema | null {
  try {
    const schema = JSON.parse(jsonSchema);
    if (!schema.properties || typeof schema.properties !== "object") return null;
    const required = new Set<string>(schema.required || []);
    const properties: SchemaProperty[] = [];
    for (const [key, prop] of Object.entries(schema.properties)) {
      const p = prop as Record<string, unknown>;
      properties.push({
        key,
        title: (p.title as string) || key,
        description: (p.description as string) || "",
        type: (p.type as string) || "string",
        enum: Array.isArray(p.enum) ? (p.enum as string[]) : undefined,
        format: (p.format as string) || "",
        default: p.default,
        required: required.has(key),
      });
    }
    return { title: (schema.title as string) || "Form", properties };
  } catch {
    return null;
  }
}

function getInitialValues(schema: ParsedSchema): Record<string, string> {
  const values: Record<string, string> = {};
  for (const prop of schema.properties) {
    if (prop.default !== undefined) {
      values[prop.key] = String(prop.default);
    } else if (prop.type === "boolean") {
      values[prop.key] = "false";
    } else {
      values[prop.key] = "";
    }
  }
  return values;
}

function parseMetadataValues(metadataContent: string | null, schema: ParsedSchema): Record<string, string> {
  if (!metadataContent) return getInitialValues(schema);
  try {
    const parsed = JSON.parse(metadataContent);
    const values: Record<string, string> = {};
    for (const prop of schema.properties) {
      const val = parsed[prop.key];
      if (val !== undefined && val !== null) {
        values[prop.key] = prop.type === "boolean" ? String(val) : String(val);
      } else {
        values[prop.key] = prop.default !== undefined ? String(prop.default) : "";
      }
    }
    return values;
  } catch {
    return getInitialValues(schema);
  }
}

function serializeValues(values: Record<string, string>, schema: ParsedSchema): string {
  const obj: Record<string, unknown> = {};
  for (const prop of schema.properties) {
    const val = values[prop.key];
    if (prop.type === "number" || prop.type === "integer") {
      obj[prop.key] = val ? Number(val) : null;
    } else if (prop.type === "boolean") {
      obj[prop.key] = val === "true";
    } else {
      obj[prop.key] = val || "";
    }
  }
  return JSON.stringify(obj);
}

interface JsonSchemaFormProps {
  jsonSchema: string;
  metadataContent: string | null;
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  readOnly?: boolean;
}

export { parseMetadataValues, serializeValues, parseSchema, getInitialValues };

export function JsonSchemaForm({ jsonSchema, values, onChange, readOnly = false }: JsonSchemaFormProps) {
  const schema = useMemo(() => parseSchema(jsonSchema), [jsonSchema]);

  if (!schema) {
    return (
      <div className="text-sm text-muted-foreground text-center py-8">
        Invalid JSON Schema
      </div>
    );
  }

  if (schema.properties.length === 0) {
    return (
      <div className="text-sm text-muted-foreground text-center py-8">
        No fields defined in this template.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {schema.properties.map((prop) => (
        <div key={prop.key} className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Label className="text-xs font-medium" htmlFor={`field-${prop.key}`}>
              {prop.title}
              {prop.required && <span className="text-destructive ml-0.5">*</span>}
            </Label>
            {prop.description && (
              <span className="text-[10px] text-muted-foreground" title={prop.description}>
                ({prop.description})
              </span>
            )}
          </div>

          {prop.type === "boolean" ? (
            <div className="flex items-center h-9">
              <Checkbox
                id={`field-${prop.key}`}
                checked={values[prop.key] === "true"}
                onCheckedChange={(v) => onChange(prop.key, v ? "true" : "false")}
                disabled={readOnly}
                className="data-[disabled]:opacity-60"
              />
              <Label htmlFor={`field-${prop.key}`} className="ml-2 text-sm cursor-pointer">
                {values[prop.key] === "true" ? "Yes" : "No"}
              </Label>
            </div>
          ) : prop.enum && prop.enum.length > 0 ? (
            <Select
              value={values[prop.key] || ""}
              onValueChange={(v) => onChange(prop.key, v)}
              disabled={readOnly}
            >
              <SelectTrigger className={cn("rounded-lg h-9", readOnly && "opacity-60")}>
                <SelectValue placeholder="Select..." />
              </SelectTrigger>
              <SelectContent>
                {prop.enum.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : prop.type === "number" || prop.type === "integer" ? (
            <Input
              id={`field-${prop.key}`}
              type="number"
              step={prop.type === "integer" ? "1" : "0.01"}
              value={values[prop.key] || ""}
              onChange={(e) => onChange(prop.key, e.target.value)}
              readOnly={readOnly}
              className={cn("rounded-lg h-9", readOnly && "opacity-60")}
            />
          ) : prop.format === "date" ? (
            <Input
              id={`field-${prop.key}`}
              type="date"
              value={values[prop.key] || ""}
              onChange={(e) => onChange(prop.key, e.target.value)}
              readOnly={readOnly}
              className={cn("rounded-lg h-9", readOnly && "opacity-60")}
            />
          ) : (
            <Input
              id={`field-${prop.key}`}
              type="text"
              value={values[prop.key] || ""}
              onChange={(e) => onChange(prop.key, e.target.value)}
              readOnly={readOnly}
              placeholder={prop.title}
              className={cn("rounded-lg h-9", readOnly && "opacity-60")}
            />
          )}
        </div>
      ))}
    </div>
  );
}
