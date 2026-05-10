"use client";

import { useEffect, useState } from "react";
import { Cpu } from "lucide-react";
import { useOcrConfig } from "@/contexts/ocr-config-context";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";

export function OcrModelSelector() {
  const { ocrModelId, setOcrModelId } = useOcrConfig();
  const [mounted, setMounted] = useState(false);
  const [inputValue, setInputValue] = useState(ocrModelId);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (mounted) setInputValue(ocrModelId);
  }, [ocrModelId, mounted]);

  useEffect(() => {
    setMounted(true);
  }, []);

  function handleSave() {
    const trimmed = inputValue.trim();
    if (trimmed) {
      setOcrModelId(trimmed);
      setOpen(false);
    }
  }

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" disabled>
        <Cpu className="size-5" />
      </Button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-xs font-mono"
          aria-label="OCR Model Configuration"
        >
          <Cpu className="size-4" />
          <span className="max-w-[100px] truncate">{ocrModelId}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56">
        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">OCR Model</p>
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSave(); }}
            placeholder="Enter model ID..."
            className="h-8 text-xs"
          />
          <Button size="sm" className="h-7 text-xs" onClick={handleSave}>
            Save
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
