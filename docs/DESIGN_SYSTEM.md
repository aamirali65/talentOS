# TalentOS — design system

**Status: specified, not yet implemented.** These are the resolved values. Task 1.3 wires them into
`src/app/globals.css` as Tailwind 4 theme variables. Until then, no screen may be built against
loose utilities, because the point of this file is that there is exactly one place to change a
value.

Binding rules and their sources live in `docs/DESIGN_SKILLS.md`. That file explains *why*; this file
records *what*. Where they disagree, `DESIGN_SKILLS.md` wins and this file is corrected.

---

## 0. Palette update — 2026-11-30 (owner direction)

The owner replaced the cool paper/ink palette with a warm cream, espresso and burnt-orange system.
The resolved values in `src/app/globals.css` are authoritative; the tables in section 2 record the
earlier values and are superseded where they differ.

| Token | Value | Use |
|---|---|---|
| `--canvas` | `#F8F4EE` | Page background |
| `--surface` | `#FFFFFF` | Cards, inputs, popovers |
| `--sunken` | `#F1EAE1` | Wells, insets, table headers |
| `--ink` | `#21150F` | Headings and body |
| `--ink-secondary` | `#6B5B51` | Supporting text |
| `--ink-muted` | `#7A6A5E` | Meta and hints (kept at AA on cream) |
| `--brand` | `#C2410C` | Links, focus, primary action (deepened from `#FF5A1F` for AA) |
| `--brand-hover` | `#9A3412` | Hover |
| `--espresso` | `#150A05` | Marketing navigation and dark bands |
| `--burnt` | `#FF5A1F` | Hero gradient and decoration |
| `--coral` | `#FFB39E` | Secondary accent |
| `--cream` | `#F8F4EE` | Light text on dark surfaces |

The marketing hero is the one sanctioned hue gradient: espresso → burnt → coral → cream, vertically,
with one soft radial glow behind the headline. It must blend into the cream canvas with no hard
edge. No other surface uses a hue gradient, gradient text, a glow or glassmorphism.

**Typeface (updated 2026-11-30).** Google Sans Flex is the interface font, self-hosted through
`next/font` (`--font-google-sans-flex`) with the fallback stack
`ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`. Geist Mono remains for figures.
The hero heading is `.hero-title`: 84px / 86px, weight 600, letter-spacing −3.53px, colour `#fff6ef`,
stepping down to 64px and 44px at the 1024px and 640px breakpoints. The marketing navigation is the
one sanctioned glass surface: `.hero-nav` at `rgba(50,37,29,0.78)` with an 18px backdrop blur.

---

## 1. Direction

The five lines, as required by `DESIGN_SKILLS.md` §3.1:

- **Product** — a hiring marketplace where candidates and employers find each other, with AI
  reading and ranking as an assistant that never decides alone.
- **Character** — measured, documentary, legible. Not friendly-startup, not enterprise-grey.
- **World** — a clerk's ledger and a document archive: warm paper, bottle-ink, ruled hairlines,
  folio numbers in the margin. Hiring is a paper process that people are asked to trust, so the
  interface looks like a record worth trusting.
- **Moments** — the match score and the application status trail. Those two places carry the accent
  and the only real craft; everything around them stays quiet.
- **Signature** — a **margin rule**: a 2px vertical hairline at the left of a section, with a small
  Geist Mono folio label (`01`, `02`) sitting in the margin above the heading. It appears on page
  sections, never on cards, and nowhere else.

The direction is the reason for the palette: warm paper rather than cool grey, and ink rather than
brand blue.

---

## 2. Colour

One neutral ramp, warm (hue ≈ 40°), very low saturation. App surfaces stay neutral; the world shows
in the accent and the two moments.

### 2.1 Light theme (default)

| Token | Value | Use |
|---|---|---|
| `--color-canvas` | `#FBFAF8` | Page background |
| `--color-surface` | `#FFFFFF` | Cards, popovers, inputs |
| `--color-sunken` | `#F3F1EC` | Wells, table header, inset panels |
| `--color-line` | `rgba(23, 22, 20, 0.10)` | Hairline borders, dividers |
| `--color-line-strong` | `rgba(23, 22, 20, 0.18)` | Input borders, focused dividers |
| `--color-ink` | `#171614` | Primary text, headings |
| `--color-ink-secondary` | `#57534E` | Secondary text, labels |
| `--color-ink-muted` | `#78716C` | Meta, captions, placeholder |
| `--color-accent` | `#1F3A5F` | Primary action, selection, the one key figure |
| `--color-accent-hover` | `#172E4C` | Hover and active for the accent |
| `--color-accent-soft` | `rgba(31, 58, 95, 0.08)` | Selected row, active nav item |
| `--color-on-accent` | `#FFFFFF` | Text on an accent fill |
| `--color-positive` | `#2F6B4F` | Meaning only: hired, verified, increase |
| `--color-negative` | `#A33A2B` | Meaning only: rejected, error, decrease |
| `--color-warning` | `#8A6A16` | Meaning only: pending, expiring |

Measured contrast, light theme:

| Pair | Ratio | Requirement |
|---|---|---|
| `ink` on `canvas` | 17.3:1 | ≥ 4.5 |
| `ink-secondary` on `canvas` | 7.3:1 | ≥ 4.5 |
| `ink-muted` on `canvas` | 4.6:1 | ≥ 4.5 |
| `ink-muted` on `surface` | 4.8:1 | ≥ 4.5 |
| `on-accent` on `accent` | 11.5:1 | ≥ 4.5 |
| `accent` on `canvas` | 11.0:1 | ≥ 4.5 |

`ink-muted` is the floor, not a target. It is for meta and captions only — never body copy. If a
design needs a fourth text tone, the answer is a different layout, not a lighter grey.

**`ink-muted` is AA on `canvas` and `surface`, not on `sunken`.** Measured in the 8.2 pass:
#7A6A5E on #F1EAE1 is **4.34:1**, under the 4.5 required for text, and axe flags it as a serious
contrast violation. A badge or caption that sits inside a `bg-sunken` well uses **`ink-secondary`**
(#6B5B51, 5.43:1 there) instead. Two places had this wrong (the completion-list badge and the
marketing product-preview chrome) and both are fixed; `e2e/accessibility.spec.ts` now scans those
screens so it cannot come back silently.

### 2.2 Dark theme

| Token | Value |
|---|---|
| `--color-canvas` | `#12110F` |
| `--color-surface` | `#1A1815` |
| `--color-sunken` | `#0C0B0A` |
| `--color-line` | `rgba(255, 255, 255, 0.10)` |
| `--color-line-strong` | `rgba(255, 255, 255, 0.18)` |
| `--color-ink` | `#F5F3EF` |
| `--color-ink-secondary` | `#B8B2A9` |
| `--color-ink-muted` | `#8A837A` |
| `--color-accent` | `#9DBBE0` |
| `--color-accent-hover` | `#B6CDEA` |
| `--color-accent-soft` | `rgba(157, 187, 224, 0.12)` |
| `--color-on-accent` | `#0C1A2B` |
| `--color-positive` | `#7FB79A` |
| `--color-negative` | `#E0928A` |
| `--color-warning` | `#D2B463` |

On dark, depth comes from surface steps plus hairlines, never from a glow. `ink-muted` measures
5.0:1 on `canvas`.

**These tokens are defined but nothing applies them yet.** `globals.css` has the `.dark` block, and
no screen sets that class on `<html>`, so every shipped screen renders the light theme. The 8.2
accessibility pass therefore measured the light theme only; if a dark switch is added, it needs its
own axe scan before it ships.

The accent inverts role on dark: it becomes a light ink so it can carry text. The accent fill is
never used behind white text in dark mode.

### 2.3 Banned

Hue gradients on surfaces, gradient text, coloured glows or shadows, radial washes, blobs behind
content, neon borders, glassmorphism, sparkle or emoji decoration. A gradient is permitted only as a
tone shift inside one neutral, and there is currently no case that needs one.

Semantic colour is never used decoratively. A green dot that is not reporting a positive state is a
bug.

---

## 3. Type

**Geist** for the interface, **Geist Mono** for figures, IDs, timestamps and folio labels. No Inter.
No italics. No weight above 600.

| Token | Size / line-height | Weight | Tracking | Use |
|---|---|---|---|---|
| `text-heading-1` | 60 / 60 | 600 | −0.03em | Marketing hero only |
| `text-heading-2` | 48 / 48 | 600 | −0.02em | Marketing section |
| `text-heading-3` | 36 / 40 | 600 | −0.02em | App page title |
| `text-heading-4` | 30 / 36 | 600 | 0 | Panel title |
| `text-heading-5` | 24 / 32 | 600 | 0 | Section title |
| `text-heading-6` | 20 / 28 | 600 | 0 | Card title |
| `text-title-1` | 20 / 28 | 500 | 0 | List group |
| `text-title-2` | 18 / 28 | 500 | 0 | Row title |
| `text-title-3` | 16 / 24 | 500 | 0 | Form label |
| `text-title-4` | 14 / 20 | 500 | 0 | Dense label |
| `text-body-1` | 16 / 24 | 400 | 0 | Default body |
| `text-body-2` | 14 / 20 | 400 | 0 | Dense body |
| `text-caption-1` | 14 / 20 | 400 | 0 | Helper, meta |
| `text-caption-2` | 12 / 16 | 400 | 0 | Timestamp, badge |
| `text-button-md` | 16 / 24 | 600 | 0 | Default button |
| `text-button-sm` | 14 / 20 | 600 | 0 | Compact button |

Rules that follow from the table:

- Hierarchy comes from size and colour, not weight. Two weights on one screen is usually one too
  many.
- No size below 12px, ever. `caption-2` is the floor.
- Negative tracking only from 30px up. Never on small text.
- Every figure that sits in a column — counts, scores, salaries, dates — uses `font-mono` and
  `tabular-nums` so digits align.
- Folio labels (`01`, `02`) are `caption-2`, `font-mono`, `ink-muted`, uppercase-free.

---

## 4. Spacing

Everything on a 4px grid. Approved steps only:

`4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80 · 96 · 128`

Tailwind's numeric scale maps to these directly (`p-1` = 4, `p-2` = 8, `p-3` = 12, `p-4` = 16,
`p-5` = 20, `p-6` = 24, `p-8` = 32, `p-10` = 40, `p-12` = 48, `p-16` = 64, `p-20` = 80, `p-24` = 96,
`p-32` = 128). A value outside the list is a mistake, not a preference.

Semantic spacing, so the same surface is always the same size:

| Context | Value |
|---|---|
| Icon-to-label gap | 8 or 10 |
| Inside a group | 8 or 12 |
| Between groups | 24 or 32 |
| Card padding (default) | 20 or 24 |
| Card padding (compact) | 16 |
| Panel padding | 24 or 32 |
| Page edge (desktop) | 32 |
| Page edge (mobile) | 16 |
| Section gap on a page | 48 or 64 |

Row heights: 32 compact, 36 default, 40–44 where the row is a touch target.
Navigation rows: 32–36, gap 2–4, section label 24 above and 8 below.

Space inside a group is always smaller than space between groups. If it is not, the grouping is
wrong.

---

## 5. Radius, borders, elevation

| Token | Value | Use |
|---|---|---|
| `--radius-control` | 8px | Buttons, inputs, selects |
| `--radius-card` | 12px | Cards, list containers |
| `--radius-panel` | 16px | Panels, dialogs, popovers |
| `--radius-pill` | 999px | Status badges only |

Nested radius: **inner = outer − padding**, never below 4px. A card at 12px with 8px padding holds
an input at 4px, not another 12px card.

Not everything is a pill. Buttons are `radius-control`. Pills are for status, and a status is a
word with a tone, not a decorative shape.

Borders are hairlines: `1px solid var(--color-line)`. Inputs use `line-strong`.

Elevation, light theme only:

| Token | Value | Use |
|---|---|---|
| `--shadow-raised` | `0 1px 2px rgba(23, 22, 20, 0.06)` | Card, sticky header |
| `--shadow-overlay` | `0 8px 24px rgba(23, 22, 20, 0.10)` | Popover, dropdown, dialog |

Dark theme uses no shadow; it uses a surface step plus `line-strong`.

---

## 6. Motion

| Token | Value |
|---|---|
| `--ease-standard` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| `--duration-hover` | `120ms` |
| `--duration-press` | `120ms` |
| `--duration-overlay` | `180ms` |
| `--duration-enter` | `320ms` |

Rules:

- Transition `color`, `background-color`, `border-color`, `opacity`, `transform` — named per
  property. Never `transition-all`.
- Never animate `width`, `height`, `top`, `left`, `margin` or a large blur.
- Enter: rise 6–12px with opacity. Press: `scale(0.98)`.
- One entrance per page load. No looping animation unless it is live data.
- Stagger 40–60ms, at most six items.
- Every screen must be complete with motion off and under `prefers-reduced-motion: reduce`.

---

## 7. Icons

Lucide only. 16px in dense rows, 18px elsewhere, stroke 1.5. One size per surface.

- An icon takes its text role's colour. It never has its own.
- Fixed icon box width plus an 8 or 10px gap, so labels align down a column.
- No emoji, anywhere, as icon or decoration.
- An icon without a label needs `aria-label`; an icon next to a label is `aria-hidden`.

---

## 8. Layout

- The app shell fills the viewport. Sidebar 240–280. Content is fluid, capped at 1440–1600.
- A page is as long as its content. No fixed-height dashboards with internal scroll unless the
  content is a table or a log.
- Never shrink the application into a narrow centred column.
- Marketing pages may centre a headline; the app never centres body content.
- One primary action per view. A second action is secondary, and a third is a menu.
- Navigation stays quiet: wordmark, links, one button. Sign in is a text link, not a second button.
- Mobile stacks in reading order. Dense previews get simpler, not scaled down.

---

## 9. Components

These are the rules task 1.3 must implement in `src/components/ui/`. shadcn/ui supplies the
behaviour; these rules supply the look. No second button component, ever.

### Button

| Variant | Fill | Text | Border |
|---|---|---|---|
| `primary` | `accent` | `on-accent` | none |
| `secondary` | `surface` | `ink` | `line-strong` |
| `ghost` | transparent | `ink-secondary` | none |
| `danger` | `negative` | `#FFFFFF` | none |

Sizes: `sm` 32px, `md` 36px, `lg` 40px. Padding `0 12px` / `0 16px` / `0 20px`.
Radius `control`. Weight 600. One icon maximum, leading.
Disabled: 40% opacity, no pointer events, `aria-disabled`.
Loading: label stays, a 16px spinner replaces the leading icon, width does not jump.

### Input, select, textarea

Height 36px (32 compact). Radius `control`. Border `line-strong`. Background `surface`.
Placeholder `ink-muted`. Focus: 2px `accent` ring at 40% with 2px offset, never `outline: none`
alone. Error: `negative` border plus a `caption-1` message below, not a red background.

Labels sit above the field, `title-3`, `ink-secondary`. A placeholder is not a label.

### Card

`surface`, `radius-card`, hairline border, `shadow-raised`, padding 20–24. A card has one heading
and one primary action at most. No card inside a card inside a card.

### Status badge

`radius-pill`, `caption-2`, weight 500, 20px tall, padding `0 8px`. Tone by meaning:
`positive` / `warning` / `negative` / neutral. Text is the status word in sentence case, never an
icon-only badge.

### Table

Header `sunken`, `title-4`, `ink-secondary`, sticky. Rows 44px, hairline separators, no zebra.
Numeric columns right-aligned with `tabular-nums`. Row hover is `accent-soft` at half strength.
Empty state is a sentence and one action, not an illustration.

### Stat card

Label (`caption-1`, `ink-secondary`), figure (`heading-4`, `font-mono`), change with its comparison
(`caption-2`, semantic tone). No sparklines, no mini bars, no decorative icon. If a figure has no
real source, the card is not built.

### Chart

One chart is clearly the largest data element on the page. A second data block is a table or a list,
not an equal chart. Muted grid, `ink-muted` mono labels, one accent for the series that matters.
Trend = line, comparison = bars, share = one stacked bar, single goal = progress bar. No 3D, no
gradients, no drop shadows on marks.

### Empty, loading, error

- Empty: what this is, why it is empty, one action. Sentence case, no exclamation mark.
- Loading: skeleton on the real layout, or a single quiet spinner. No shimmer on headings.
- Error: what failed, what to do, a retry control. Never a raw stack trace or a bare "Error".

### Dialog

`panel`, `shadow-overlay`, max width 480 or 640. Title `heading-6`, description `body-2`,
`ink-secondary`. Actions right-aligned, primary last. Escape closes; focus returns to the trigger.

---

## 10. Tailwind 4 theme block

The implementation for task 1.3. This is the single source of resolved values; `globals.css` should
contain this and nothing that duplicates it.

```css
@import "tailwindcss";

@theme {
  --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;

  --color-canvas: #fbfaf8;
  --color-surface: #ffffff;
  --color-sunken: #f3f1ec;
  --color-line: rgba(23, 22, 20, 0.10);
  --color-line-strong: rgba(23, 22, 20, 0.18);
  --color-ink: #171614;
  --color-ink-secondary: #57534e;
  --color-ink-muted: #78716c;
  --color-accent: #1f3a5f;
  --color-accent-hover: #172e4c;
  --color-accent-soft: rgba(31, 58, 95, 0.08);
  --color-on-accent: #ffffff;
  --color-positive: #2f6b4f;
  --color-negative: #a33a2b;
  --color-warning: #8a6a16;

  --radius-control: 8px;
  --radius-card: 12px;
  --radius-panel: 16px;

  --shadow-raised: 0 1px 2px rgba(23, 22, 20, 0.06);
  --shadow-overlay: 0 8px 24px rgba(23, 22, 20, 0.10);

  --ease-standard: cubic-bezier(0.22, 1, 0.36, 1);
}

@media (prefers-color-scheme: dark) {
  @theme {
    --color-canvas: #12110f;
    --color-surface: #1a1815;
    --color-sunken: #0c0b0a;
    --color-line: rgba(255, 255, 255, 0.10);
    --color-line-strong: rgba(255, 255, 255, 0.18);
    --color-ink: #f5f3ef;
    --color-ink-secondary: #b8b2a9;
    --color-ink-muted: #8a837a;
    --color-accent: #9dbbe0;
    --color-accent-hover: #b6cdea;
    --color-accent-soft: rgba(157, 187, 224, 0.12);
    --color-on-accent: #0c1a2b;
    --color-positive: #7fb79a;
    --color-negative: #e0928a;
    --color-warning: #d2b463;
    --shadow-raised: none;
    --shadow-overlay: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

Two notes for whoever implements this:

1. `@theme` inside a media query is not supported by Tailwind 4. Dark mode must be expressed as a
   `:root[data-theme="dark"]` / `.dark` selector block with plain custom properties, or via
   `@custom-variant dark`. Do not ship the block above unchanged — adapt it, and correct this file
   if the adaptation differs.
2. Named text styles are not in `@theme` because Tailwind has no text-style token. They become
   `@utility` rules or a small `components.css` layer; whichever is chosen, the table in §3 is the
   authority.

---

## 11. Copy rules

Condensed from `DESIGN_SKILLS.md` §3.5, because they are part of the interface, not an afterthought.

- No exclamation marks. No `Welcome back, Aamir!`. The title names the context.
- Sentence case. No uppercase tracked labels.
- No trailing periods on headings, labels, buttons or captions.
- Short labels: `Search`, not `Search anything...`.
- Banned hype: supercharge, seamless, unlock, magic, revolutionise, game-changing. Do not put
  `AI-powered` on everything.
- No invented metrics, testimonials or logos. No `10x faster`, no `Loved by 10,000+ teams`.
- A change states its comparison: `+12% vs last month`.
- Seed data must be visibly seed data. It is never presented as real users or real hiring activity.
- AI output is labelled as AI output, and never phrased as a decision: `Suggested match`, not
  `Best candidate`.

---

## 12. Credits

The design rules condensed in `DESIGN_SKILLS.md` and resolved here draw on **unslop** by Damir
Sokolovsky (https://github.com/heydamir/unslop), licensed CC BY 4.0. Adaptations of its guidance in
this document are shared under the same licence, with attribution.

---

## 13. What is not decided yet

Recorded so the gaps are visible rather than discovered mid-build:

1. **The theme block above is untested.** Tailwind 4 rejects `@theme` inside a media query, as noted
   in §10. The dark-mode implementation needs to be written and verified in task 1.3.
2. **No dark-mode toggle.** The tokens exist; the switch and its persistence do not.
3. **No motion tokens applied yet.** Durations are specified; nothing animates until Phase 3.
4. **Chart library not chosen.** The rules are set; the dependency is not. Decide at task 6.5, and
   prefer a library that can be styled down to hairlines rather than one with its own visual
   identity.
5. **Focus ring on dark is untested** against `accent` at 40%. Verify in task 1.3 with a real
   keyboard pass.
6. **The folio signature is unproven.** It may read as decoration rather than structure on dense
   screens. If it does not earn its place by Phase 3, drop it and record the decision here.
