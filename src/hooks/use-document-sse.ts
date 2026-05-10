import { useEffect, useRef, useCallback } from "react";
import type { DocumentLogEntry } from "@/lib/types/document";

const BASE = process.env.NEXT_PUBLIC_AUTH_API_BASE_URL || "http://localhost:5184";

interface UseDocumentSSEOptions {
  documentId: string;
  type: "ocr" | "gen-qa";
  enabled: boolean;
  onMessage: (data: DocumentLogEntry) => void;
  onError?: (error: Event) => void;
  onClose?: () => void;
}

export function useDocumentSSE({
  documentId,
  type,
  enabled,
  onMessage,
  onError,
  onClose,
}: UseDocumentSSEOptions) {
  const esRef = useRef<EventSource | null>(null);
  const callbacksRef = useRef({ onMessage, onError, onClose });

  useEffect(() => {
    callbacksRef.current = { onMessage, onError, onClose };
  });

  const connect = useCallback(() => {
    if (esRef.current) {
      esRef.current.close();
      esRef.current = null;
    }

    const url = `${BASE}/api/v1/documents/${documentId}/notifications?type=${type}`;
    const es = new EventSource(url, { withCredentials: true });
    esRef.current = es;

    es.onmessage = (event) => {
      try {
        const raw = JSON.parse(event.data);
        const data: DocumentLogEntry = {
          documentId: raw.DocumentId,
          timestamp: raw.Timestamp,
          message: raw.Message,
          status: raw.Status,
          processType: raw.ProcessType,
          processingTime: raw.ProcessingTime,
          stage: raw.Stage,
        };
        callbacksRef.current.onMessage(data);
        if (
          data.status === "Succeeded" ||
          data.status === "Successed" ||
          data.status === "Failed" ||
          data.status === "Canceled"
        ) {
          es.close();
          esRef.current = null;
        }
      } catch {
        // ignore malformed messages
      }
    };

    es.onerror = (event) => {
      callbacksRef.current.onError?.(event);
    };

    return es;
  }, [documentId, type]);

  useEffect(() => {
    if (!enabled) {
      if (esRef.current) {
        esRef.current.close();
        esRef.current = null;
      }
      return;
    }

    const es = connect();

    return () => {
      es.close();
      esRef.current = null;
      callbacksRef.current.onClose?.();
    };
  }, [enabled, connect]);

  return { reconnect: connect };
}
