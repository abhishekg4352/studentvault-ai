# UI Guidelines

Visual language lives in `DESIGN_SYSTEM.md`. This document covers behaviour: the
states every feature must handle and the bar it must clear.

## The four states

Every view that loads data must handle all four. A feature with only the happy path
is not done.

| State | Requirement |
|---|---|
| **Loading** | Skeletons that mirror the real layout — never a bare spinner for page content, never a layout shift when data lands |
| **Empty** | Explain what belongs here and offer the action that fills it. Use `src/components/shared/EmptyState.tsx` |
| **Error** | Say what failed and offer a retry. Never surface a raw exception |
| **Success** | The rendered content |

Partial failure counts: if three widgets load and one fails, that widget shows its
own error, not a blank space and not a whole-page error.

## Skeletons

Use `src/components/ui/skeleton.tsx` with `animate-shimmer`. Match the real
content's dimensions so nothing jumps. Long AI generations should stream or show
progress, not sit on a skeleton indefinitely.

## Responsiveness

Mobile-first. Students are on phones.

- Verify at **375px**, **768px**, and **1280px**.
- No horizontal page scroll at any width. Wide tables, code blocks, and diagrams
  scroll inside their own `overflow-x-auto` container.
- Touch targets ≥ 44px.
- Sidebars and multi-panel layouts (the workspace shell) collapse to a single
  column on mobile.

## Dark mode

Non-negotiable, and it is the primary theme. Every surface uses semantic tokens so
both themes come free — hardcoded colours are the only way to break it. Check every
new screen in both.

## Accessibility

- Semantic HTML first; ARIA only when semantics can't express it.
- Every interactive element is keyboard reachable, with a visible focus ring
  (`ring` token). Never remove focus outlines.
- Icon-only buttons carry an `aria-label`.
- Inputs have associated `<label>`s.
- Body text meets WCAG AA contrast (4.5:1) in **both** themes — verify
  `muted-foreground` on tinted surfaces.
- Never encode meaning in colour alone: pair the red "at risk" bar with an icon and
  text.
- Modals trap focus and close on `Escape` (Radix handles this — don't bypass it).
- Respect `prefers-reduced-motion`.

## Motion

Purposeful only — motion should explain a change, not decorate it. 150–300ms,
ease-out, `transform`/`opacity` only. Nothing that delays interaction.

## Forms

Inline validation on blur, not on every keystroke. Disable submit while pending and
show progress. Never clear user input on error. Destructive actions confirm through
`alert-dialog`.

## Content

Plain language, aimed at a student who may be 11 years old. Errors say what
happened and what to do next. No jargon, no blame, no raw error codes.

## Definition of done

- [ ] Loading, empty, error, and success states
- [ ] Skeletons match final layout; no layout shift
- [ ] Verified at 375 / 768 / 1280
- [ ] Verified in light **and** dark
- [ ] Keyboard navigable with visible focus
- [ ] Labels on inputs and icon-only buttons
- [ ] AA contrast in both themes
- [ ] Reduced motion respected
- [ ] No hardcoded colours
- [ ] Copy is clear to a young student
