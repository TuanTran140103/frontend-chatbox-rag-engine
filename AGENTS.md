# Cognitive Canvas Design System

---

## 🏗️ Project Architecture

### Tech Stack
- **Framework:** Next.js 16.2.4 (App Router)
- **React:** 19.2.4
- **Data Fetching:** TanStack React Query v5
- **Styling:** Tailwind CSS v4 + shadcn/ui v4
- **UI Primitives:** radix-ui
- **Language:** TypeScript

### Directory Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (public)/           # Public routes (login, landing page)
│   ├── (protected)/        # Auth-protected routes (grouped)
│   │   ├── (admin)/        # Admin role routes
│   │   │   └── admin/      # /admin/* pages
│   │   │       ├── datasets/           # Dataset management
│   │   │       │   └── [datasetId]/
│   │   │       │       └── shares/     # Dataset sharing
│   │   │       ├── users/             # User management
│   │   │       │   └── [userId]/
│   │   │       │       └── positions/  # User positions
│   │   │       ├── org/               # Organization tree
│   │   │       │   └── [ouId]/         # OU detail page
│   │   │       ├── dashboard/          # Admin dashboard
│   │   │       └── page.tsx            # /admin root
│   │   │       └── layout.tsx          # Admin layout
│   │   ├── (user)/        # User role routes
│   │   │   └── user/       # /user/* pages
│   │   │       ├── dashboard/
│   │   │       ├── datasets/
│   │   │       │   └── intelligence/    # AI features
│   │   │       │       └── [datasetId]/
│   │   │       ├── documents/
│   │   │       └── settings/
│   │   └── layout.tsx     # Protected layout (auth guard)
│   ├── layout.tsx         # Root layout (providers)
│   └── globals.css        # Global styles + CSS variables
│
├── components/
│   ├── ui/                # shadcn/ui base components (20+)
│   ├── auth/              # Auth-related components
│   ├── providers/        # React Query provider
│   ├── header.tsx         # App header
│   └── theme-toggle.tsx   # Dark/light mode toggle
│
├── contexts/
│   ├── auth-context.tsx   # Auth state + methods
│   └── theme-provider.tsx # Theme state
│
├── hooks/
│   └── use-org-tree.ts    # Org tree CRUD operations
│
└── lib/
    ├── services/
    │   ├── admin.ts        # Admin API (Org, Users, Datasets, Stats)
    │   ├── auth.ts         # Auth API (login, logout, register)
    │   ├── user.ts         # User API (profile, positions)
    │   └── intelligence.ts  # AI/Intelligence features (mock)
    ├── types/
    │   ├── admin.ts        # Admin DTOs
    │   ├── user.ts         # User DTOs
    │   └── intelligence.ts # AI types
    ├── utils.ts            # cn() helper
    └── server-query.ts     # Server-side query utilities
```

### Route Groups (App Router)

| Group | Purpose | Auth |
|-------|---------|------|
| `(public)` | Login, landing | None |
| `(protected)` | All authenticated routes | Required |
| `(admin)` | Admin dashboard pages | Admin role |
| `(user)` | User dashboard pages | User role |

### Component Organization

| Location | Purpose | Examples |
|----------|---------|----------|
| `components/ui/` | Base UI primitives | Button, Input, Dialog, Table |
| `components/auth/` | Auth-specific components | UserProfile |
| `components/providers/` | Context providers | QueryProvider |

### Service Layer

**Base URL:** `NEXT_PUBLIC_AUTH_API_BASE_URL` (default: `http://localhost:5184`)

| Service | API Base | Purpose |
|---------|----------|---------|
| `adminService` | `/api/v1/admin/*` | Org tree, users, datasets, stats |
| `userService` | `/api/v1/user/*` | Profile, positions, managers |
| `authService` | `/api/auth/*` | Login, logout, register, me |
| `intelligenceService` | Mock | AI dataset features |

**Error Handling Pattern:**
```typescript
// HttpError class in admin.ts
throw new HttpError(res.status, res.statusText, body);

// getApiErrorMessage() for user-friendly messages
```

### Data Types

| File | Types |
|------|-------|
| `lib/types/admin.ts` | OrgNode, UserDto, DatasetDto, StorageChartItem, etc. |
| `lib/types/user.ts` | UserPositionDto, MyProfileDto, ManagerInfoDto |
| `lib/types/intelligence.ts` | DatasetItem, FolderItem, DocumentItem |

### React Query Conventions

| Query Key | Purpose |
|-----------|---------|
| `["auth", "user"]` | Current user |
| `["admin", "org-tree"]` | Organization tree |

### ⚠️ Mutation + SSE Pitfall — Do NOT `refetch` on SSE connect

**Problem:** `SSESubscriber` component (trong `datasets/[datasetId]/page.tsx`) mount → `useEffect` với `[]` dependency → gọi `refetchItems()` → gây request GET `/items` không cần thiết mỗi lần trigger OCR/GenQA.

**Rule:** Mutation `onSuccess` + SSE `onMessage` handler đã dùng `queryClient.setQueryData` để update cache optimistically. **Không cần `refetch` / `invalidateQueries` khi SSE connect.** Việc mount `SSESubscriber` chỉ để lắng nghe event, không phải để refresh data.

**Đúng:**
- Mutation `onSuccess` → `setQueryData` update cache
- SSE `onMessage` → `setQueryData` update cache tiếp
- `SSESubscriber` mount → **không gọi refetch**

**Sai:**
- `SSESubscriber` `onConnect` → `refetchItems()` — gây request `/items` thừa

### Context Providers

| Provider | Purpose |
|----------|---------|
| `AuthProvider` | Auth state, login/logout methods |
| `ThemeProvider` | Dark/light mode |
| `QueryProvider` | TanStack Query client |
| `TooltipProvider` | Tooltip components |

---

## 💎 Design Philosophy: "Enterprise Flat"
The application uses a clean, professional flat design system focused on clarity, speed, and banking-grade reliability.

### 1. Core Principles
*   **Solid Colors, No Glassmorphism:** Use solid backgrounds (`bg-card`, `bg-surface-container-lowest`) instead of transparency + blur for better performance.
*   **The "Border-Border" Rule:** Sectioning is done via `border-border` (subtle `#e2e8f0` / `#334155`) instead of background tonal shifts.
*   **Data-First Layout:** Clean tables, clear typography, generous whitespace.
*   **Interaction Feedback:** Use `hover:bg-muted` instead of scale transforms or glow effects.
*   **Zero Unnecessary Animation:** No pulse-soft, no scale transitions. Only skeleton loading states.

## 🎨 Color Palette & Tokens

### Brand Colors
| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `--primary` | `#b91c1c` (red-700) | `#ef4444` (red-500) | Primary actions, Active indicators |
| `--primary-foreground` | `#ffffff` | `#ffffff` | Text on primary |
| `--primary-brand` | `#b91c1c` | `#ef4444` | Brand identity (banking red) |
| `--secondary-brand` | `#475569` | `#94a3b8` | Neutral secondary elements |

### Surface Colors (Neutral - Slate-based)
| Token | Light Mode | Dark Mode | Usage |
|-------|-----------|-----------|-------|
| `--background` | `#f8fafc` (slate-50) | `#0b1121` | Main application backdrop |
| `--surface` | `#f8fafc` | `#0b1121` | Layout surfaces |
| `--surface-container-low` | `#f1f5f9` (slate-100) | `#1e293b` (slate-800) | Secondary surfaces |
| `--surface-container-lowest` | `#ffffff` | `#020617` | Sidebar, content cards |
| `--card` | `#ffffff` | `#1e293b` | Card backgrounds |
| `--border` | `#e2e8f0` (slate-200) | `#334155` | Subtle borders |
| `--muted-foreground` | `#64748b` (slate-500) | `#94a3b8` (slate-400) | Supporting text |

### Chart Colors (Admin Dashboard)
| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `--chart-1` | `#b91c1c` | `#ef4444` | Primary metric (red) |
| `--chart-2` | `#2563eb` | `#60a5fa` | Secondary data (blue) |
| `--chart-3` | `#059669` | `#34d399` | Success states (emerald) |
| `--chart-4` | `#d97706` | `#fbbf24` | Warnings (amber) |
| `--chart-5` | `#7c3aed` | `#a78bfa` | AI features (violet) |

## 🛠 CSS Implementation Notes

### Card Pattern (Flat)
```css
/* Use solid backgrounds, no glass */
.card-flat {
  @apply bg-card border border-border rounded-xl;
}
```

### Sidebar Pattern
```css
/* Solid, no backdrop-blur */
.sidebar-flat {
  @apply bg-surface-container-lowest border-r border-border;
}
```

### Header Pattern
```css
.header-flat {
  @apply bg-background border-b border-border h-14;
}
```

### Hover States
```css
/* Solid background change, no scale/transform */
.hover-cell {
  @apply hover:bg-muted transition-colors;
}
```

### Focus & Outline
*   Always suppress default browser focus rings: `focus:ring-0 focus-visible:ring-0 outline-none`.
*   Use `focus-visible:ring-1 focus-visible:ring-ring` only on text inputs.

## 📐 Layout Constants
*   **Admin Sidebar Width:** `w-60`.
*   **Header Height:** `h-14` (Admin) / `h-16` (User).
*   **Border Radius:** Use `rounded-lg` (default) or `rounded-xl` for cards and `rounded-full` for badges.
*   **Table Cells:** Padding `px-5 py-3` for comfort.
