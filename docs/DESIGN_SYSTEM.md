# Design System

Premium, minimal, fast. Reference points: Apple, Linear, Notion, Raycast, Vercel.

**Dark mode first** — class-based (`darkMode: ["class"]`), so every token has a
light and dark value and every component must be checked in both.

## Tokens

All colour is defined as HSL channel triplets in CSS variables in
`src/app/globals.css` and consumed through Tailwind. **Never hardcode a hex value.**

```tsx
className="bg-background text-foreground border-border"   // correct
style={{ background: "#0b1120" }}                          // wrong
```

### Semantic colours

| Token | Use |
|---|---|
| `background` / `foreground` | Page surface and body text |
| `card` / `card-foreground` | Raised surfaces |
| `popover` / `popover-foreground` | Overlays, menus |
| `primary` / `primary-foreground` | Brand actions — blue `221 83% 53%` light, `217 91% 60%` dark |
| `secondary` / `secondary-foreground` | Secondary actions |
| `muted` / `muted-foreground` | De-emphasised surfaces and text |
| `accent` / `accent-foreground` | Hover and highlight states |
| `destructive` / `destructive-foreground` | Deletion and error |
| `border` / `input` / `ring` | Edges and focus |

Semantic status colours (emerald for success/safe, red for risk) are used directly
from the Tailwind palette; keep both a light and dark variant, e.g.
`bg-emerald-100 dark:bg-emerald-500/20`.

### Radius

`--radius: 0.75rem` drives `rounded-lg` (full), `rounded-md` (−2px), `rounded-sm`
(−4px). Prefer these over fixed radii so the system stays adjustable.

### Elevation

Custom shadows, all tinted with the primary hue rather than pure black:

| Class | Use |
|---|---|
| `shadow-glass` | Default raised surface |
| `shadow-glass-lg` | Modals, popovers |
| `shadow-glow` / `shadow-glow-lg` | Emphasis, active states |
| `shadow-inner-glow` | Inset highlight on glass surfaces |

### Glassmorphism

`--glass-bg`, `--glass-border`, `--glass-shadow` back the frosted surfaces. Pair a
translucent background with `backdrop-blur` and a hairline border. Use it for
chrome — sidebars, overlays, headers — not for dense reading surfaces, where it
hurts legibility.

### Motion

Built-in animations: `animate-shimmer` (2.5s, skeleton loading), `animate-float`
(3s), `animate-fade-in` (0.5s), `animate-scale-in` (0.3s). Framer Motion handles
anything more complex.

Keep entrances at **150–300 ms** and ease-out. Animate `transform` and `opacity`
only. Respect `prefers-reduced-motion`.

### Typography

Inter via `--font-inter`, with a full system fallback stack. Use Tailwind's scale;
`tabular-nums` for figures that update in place (timers, percentages, scores).

### Spacing

Tailwind's 4px scale. Card padding `p-5`/`p-6`, section gaps `gap-6`, tight
groupings `gap-2`/`gap-3`. Consistency matters more than any individual value.

## Components

`src/components/ui/` holds the shadcn/Radix primitives — the system's vocabulary:

`alert-dialog` · `avatar` · `badge` · `button` · `card` · `dialog` ·
`dropdown-menu` · `input` · `label` · `progress` · `select` · `separator` ·
`skeleton` · `tabs` · `textarea`

Rules:

- **Compose primitives; never fork them.** If a primitive can't express something,
  extend it with an optional prop, backward compatibly — as `Progress` does with
  `indicatorClassName`.
- Merge classes with `cn()` from `src/lib/utils`, and always accept an incoming
  `className`.
- Variants use `class-variance-authority`, not conditional string soup.
- Forward refs on anything wrapping a Radix primitive.
- Icons come from `lucide-react`, sized in `h-4 w-4` / `h-5 w-5`, and are given
  `aria-hidden` when decorative.

Module-specific components live in `src/components/<module>/`; anything used by two
or more modules moves to `src/components/shared/`.
