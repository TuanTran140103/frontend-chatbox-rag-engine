# Design System Strategy: The Intelligent Layer

## 1. Overview & Creative North Star
**Creative North Star: "The Cognitive Canvas"**

This design system moves away from the "cluttered dashboard" trope of legacy document management. Instead, it treats the interface as an intelligent, living canvas. We move beyond "standard" UI by employing **Intentional Asymmetry** and **Tonal Depth**. 

The "Cognitive Canvas" rejects rigid, boxed-in layouts in favor of an editorial approach where white space is a functional tool, not just a gap. We break the template look by using a hyper-tight typography scale against expansive, airy backgrounds, allowing the AI’s "processing" states to feel like a natural extension of the user’s workflow rather than a disruptive loading bar.

---

## 2. Colors & Surface Architecture
The palette is a sophisticated blend of deep technical blues and intellectual purples. We do not use "flat" colors; we use tonal transitions to signify hierarchy.

### The "No-Line" Rule
**Strict Directive:** 1px solid borders are prohibited for sectioning. 
Structure is defined through background shifts. To separate a sidebar from a main content area, use `surface-container-low` against `surface`. To highlight a document preview, use `surface-container-lowest` on top of `surface-container`. The interface should feel like stacked sheets of fine, semi-translucent paper.

### Surface Hierarchy & Nesting
*   **Base:** `surface` (#faf8ff) for the widest layout areas.
*   **Nesting:** Place a `surface-container-low` (#f2f3ff) block for secondary controls. 
*   **Focus:** Use `surface-container-lowest` (#ffffff) for the actual document content to maximize contrast and readability.

### The "Glass & Gradient" Rule
For AI-driven elements (AI summaries, chat overlays, or processing states), use **Glassmorphism**:
*   **Fill:** `surface_variant` (#dae2fd) at 60% opacity.
*   **Effect:** `backdrop-blur: 20px`.
*   **Signature Texture:** Use a subtle linear gradient for primary CTAs transitioning from `primary` (#003fab) to `primary_container` (#0455dd). This provides a "glow" that signifies active intelligence.

---

## 3. Typography: Editorial Authority
We use a dual-typeface system to balance technical precision with high-end readability.

*   **Display & Headlines (Manrope):** Chosen for its geometric modernism. Use `display-lg` and `headline-md` with tighter letter-spacing (-0.02em) to create an authoritative, editorial feel. Headlines should often be left-aligned with significant "breathable" margins to the right to embrace asymmetry.
*   **Body & UI (Inter):** The workhorse. Inter is used for all functional data. Use `body-md` for document metadata and `label-sm` in all-caps with +0.05em tracking for category tags to signify "System Data."

---

## 4. Elevation & Depth
Depth is achieved through **Tonal Layering**, not structural shadows.

*   **The Layering Principle:** Instead of a shadow, a card gains "lift" by switching from `surface-container` to `surface-container-lowest`. 
*   **Ambient Shadows:** For floating AI modals or dropdowns, use an ultra-diffused shadow: `box-shadow: 0 24px 48px -12px rgba(19, 27, 46, 0.08)`. Note the use of `on_surface` (#131b2e) as the shadow tint rather than pure black.
*   **The Ghost Border:** If a boundary is required for accessibility, use a "Ghost Border": `outline-variant` (#c7c4d8) at **15% opacity**. It should be felt, not seen.

---

## 5. Components

### Sleek Cards
*   **Structure:** No borders. Use `surface-container-low`.
*   **Interaction:** On hover, transition the background to `surface-container-high` and apply an `xl` (0.75rem) corner radius.
*   **Content:** Forbid divider lines. Separate header from body using `1.5rem` of vertical padding.

### Processing & Progress Indicators
*   **AI Pulse:** For document analysis, use a non-linear progress bar. A gradient stroke moving from `secondary` (#712ae2) to `tertiary_fixed_dim` (#89ceff).
*   **State:** Use a `surface_tint` pulse effect on the container to show the AI is "thinking" without blocking the user's view.

### Primary Action Buttons
*   **Style:** `primary` (#003fab) background with `on_primary` (#ffffff) text.
*   **Shape:** `full` (pill-shaped) for high-level actions; `lg` (0.5rem) for contextual actions.
*   **Elevation:** No shadow. Use a 10% white overlay on hover to signify interactivity.

### Smart Input Fields
*   **Default State:** `surface-container-highest` background, no border.
*   **Focus State:** A 2px "Ghost Border" using `primary` at 40% opacity and a subtle `surface_tint` glow.
*   **Typography:** Labels use `label-md` in `on_surface_variant`.

### Semantic Chips
*   **Usage:** For document tags or AI-extracted entities.
*   **Style:** Use `secondary_fixed` (#eaddff) with `on_secondary_fixed` (#25005a). No border, `full` radius.

---

## 6. Do's and Don'ts

### Do
*   **Do** use asymmetrical margins (e.g., 80px left, 120px right) to create a high-end editorial feel.
*   **Do** rely on `title-sm` and `label-md` for information density rather than adding lines and boxes.
*   **Do** use `secondary` (#712ae2) sparingly—only for AI-augmented insights or "magic" moments.

### Don't
*   **Don't** use pure black (#000000) for text. Always use `on_surface` (#131b2e) to maintain the sophisticated deep-blue tonal range.
*   **Don't** use standard "Loading Spinners." Use shimmering skeleton states or tonal pulses.
*   **Don't** use `DEFAULT` (0.25rem) rounding for large containers. Reserved `xl` (0.75rem) for cards and `full` for interactive pills to maintain a soft, approachable high-tech feel.