"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";

const DEFAULT_MODEL = "chandraocr";
const STORAGE_KEY = "ocr-model-id";

interface OcrConfigContextType {
  ocrModelId: string;
  setOcrModelId: (modelId: string) => void;
}

const OcrConfigContext = createContext<OcrConfigContextType | undefined>(undefined);

function getInitialModelId(): string {
  if (typeof window === "undefined") return DEFAULT_MODEL;
  return localStorage.getItem(STORAGE_KEY) || DEFAULT_MODEL;
}

export function OcrConfigProvider({ children }: { children: React.ReactNode }) {
  const [ocrModelId, setOcrModelIdState] = useState<string>(() => getInitialModelId());

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) setOcrModelIdState(stored);
  }, []);

  const setOcrModelId = useCallback((modelId: string) => {
    setOcrModelIdState(modelId);
    localStorage.setItem(STORAGE_KEY, modelId);
  }, []);

  return (
    <OcrConfigContext.Provider value={{ ocrModelId, setOcrModelId }}>
      {children}
    </OcrConfigContext.Provider>
  );
}

export function useOcrConfig() {
  const context = useContext(OcrConfigContext);
  if (!context) {
    throw new Error("useOcrConfig must be used within an OcrConfigProvider");
  }
  return context;
}
