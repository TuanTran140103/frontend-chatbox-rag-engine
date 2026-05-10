# Fix: Trigger GenQA gây refetch `/items`

## Vấn đề

Khi click "Trigger GenQA" ở `datasets/[datasetId]/page.tsx`, một request GET `/items` được gửi để reload danh sách items không cần thiết.

## Root Cause

Flow:

1. Mutation `triggerGenQaMutation.onSuccess` → `setActiveSseDocs` thêm entry → re-render
2. `allSseDocs` có entry mới → `SSESubscriber` component **mount**
3. `SSESubscriber` có `useEffect(() => { onConnectRef.current?.(); }, [])` chạy 1 lần khi mount
4. `onConnect` được truyền là `() => refetchItems()` ⇒ gọi **GET `/items`**

## Fix

3 files cần sửa, tất cả trong `datasets/[datasetId]/page.tsx`:

### 1. Xoá `onConnect` khỏi `SSESubscriber` component (dòng 124-144)

**Before:**
```tsx
function SSESubscriber({
  documentId,
  type,
  onMessage,
  onConnect,
}: {
  documentId: string;
  type: "ocr" | "gen-qa";
  onMessage: (data: DocumentLogEntry) => void;
  onConnect?: () => void;
}) {
  const onConnectRef = useRef(onConnect);
  useEffect(() => {
    onConnectRef.current = onConnect;
  });
  useDocumentSSE({ documentId, type, enabled: true, onMessage });
  useEffect(() => {
    onConnectRef.current?.();
  }, []);
  return null;
}
```

**After:**
```tsx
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
```

### 2. Xoá `onConnect` prop khỏi JSX render (dòng 1110-1118)

**Before:**
```tsx
{Array.from(allSseDocs.entries()).map(([docId, type]) => (
  <SSESubscriber
    key={docId + type}
    documentId={docId}
    type={type}
    onMessage={(data) => handleSseMessage(docId, type, data)}
    onConnect={() => refetchItems()}
  />
))}
```

**After:**
```tsx
{Array.from(allSseDocs.entries()).map(([docId, type]) => (
  <SSESubscriber
    key={docId + type}
    documentId={docId}
    type={type}
    onMessage={(data) => handleSseMessage(docId, type, data)}
  />
))}
```

### 3. Xoá import `useRef` nếu không còn dùng elsewhere (dòng 1)

Kiểm tra nếu `useRef` không còn được dùng ở đâu khác trong file thì xoá khỏi import. Nếu vẫn còn dùng thì giữ nguyên.
