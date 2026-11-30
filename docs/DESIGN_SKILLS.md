# Design skills: installed set and binding rules

TalentOS must not look like a generated dashboard. The four repositories named in
`docs/MASTER_SPEC.md` section 4, plus a second set added at the owner's request, are installed as
agent skills. This file records exactly what was installed, what each one is for, and the rules
taken from them that the codebase must follow.

Everything below was installed and verified on this machine. Nothing here is aspirational.

This file states the *rules*. The *values* they resolve to — the colour ramp, text styles, spacing
steps, radius, shadows, motion tokens and component rules — live in
[`docs/DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md). Read both before building a screen; change a value
there, not in a component.

---

## 1. Installed skills

Installed project-locally with the `skills` CLI (`npx skills add ... -a opencode --copy`) so the
same set is reproducible for Aamir and Ahmed. Versions are pinned by commit in
`skills-lock.json` at the repository root, which is committed.

| Skill | Source repository | Pinned commit | Content hash (first 12) | Used for |
|---|---|---|---|---|
| `unslop` | `heydamir/unslop` | `620163eedb35` | `34b16270083f` | Design audit after every major UI phase; spacing, color, type, copy and motion passes |
| `apple-design` | `dickwu/apple-design-skill` | `ab027f02f515` | `062014578059` | Accessibility, interaction states, form and feedback craft |
| `awwwards` | `juliobsz/skills` | `add880bd6ec9` | `a4a0f0530462` | Art direction, typography, layout and motion references for the public pages |
| `jury` | `juliobsz/skills` | `add880bd6ec9` | `4d2a744cb7ce` | Scored design review of a built page, with evidence |
| `landing-page-design` | `elayadesign/ai-design-skills` | `456d9e0d3e2d` | `98fa8463d5fc` | Marketing page structure, copy rules, named text styles, spacing and radius tokens |
| `figma-designer` | `elayadesign/ai-design-skills` | `456d9e0d3e2d` | `7dd0425720ec` | Only if design work moves into Figma; no Figma MCP is connected today |

`jury` ships inside `juliobsz/skills` alongside `awwwards`; both were installed from the same
commit, which is why the hashes share a commit but differ by skill path.

### 1.1 Extended set (owner request)

A further six source repositories were installed on the owner's request: once globally, so they
are available in every OpenCode session, and once project-locally, so the set is reproducible for
both developers.

| Skill | Source repository | Pinned commit | Content hash (first 12) | Used for |
|---|---|---|---|---|
| `hallmark` | `nutlope/hallmark` | `04977e15f3df` | `e5d4ee5cf0af` | New page or screen design; "looks designed, not generated" direction |
| `design-taste-frontend` | `leonxlnx/taste-skill` | `952435f63ace` | `b10eab0a9684` | Anti-slop frontend pass: copy voice, one system, real product UI, finish gate |
| `impeccable` | `pbakaus/impeccable` | `89dd7ea1627f` | `f67882e6c8a0` | Review, critique, polish, simplify, harden, animate an interface |
| `ui-ux-pro-max` | `nextlevelbuilder/ui-ux-pro-max-skill` | `8dcc92c1970f` | `aebf31005304` | Searchable UI/UX intelligence: styles, palettes, font pairings, UX guidelines, charts |
| `ui-styling` | `nextlevelbuilder/ui-ux-pro-max-skill` | `8dcc92c1970f` | `3f83a2e04d71` | shadcn/ui + Tailwind component and layout craft |
| `design-system` | `nextlevelbuilder/ui-ux-pro-max-skill` | `8dcc92c1970f` | `9d5c24edd903` | Token architecture (primitive → semantic → component), component specs |
| `banner-design` | `nextlevelbuilder/ui-ux-pro-max-skill` | `8dcc92c1970f` | `4b22f6f48afc` | Marketing banners and social assets, if ever needed |
| `brand` | `nextlevelbuilder/ui-ux-pro-max-skill` | `8dcc92c1970f` | `b721d4190698` | Brand voice, visual identity, messaging |
| `design` | `nextlevelbuilder/ui-ux-pro-max-skill` | `8dcc92c1970f` | `9ae95b3297d9` | Logo, icon, CIP and presentation design — not part of the current build |
| `slides` | `nextlevelbuilder/ui-ux-pro-max-skill` | `8dcc92c1970f` | `059825b15a50` | HTML presentations — not part of the current build |
| `graphify` | `Graphify-Labs/graphify` | `5d962d2da8a9` | `6b38442985f3` | Codebase knowledge graph for architecture questions |
| `code-simplifier`, `design-patterns`, `issue-triage`, `pr-triage`, `rtk-tdd`, `rtk-triage`, `tdd-rust` | `rtk-ai/rtk` | `c0b593a42fa7` | see `skills-lock.json` | Rust/RTK-specific. Installed at the owner's request; not applicable to this Next.js repository, so they are reference-only here |

The `banner-design`, `brand`, `design`, `slides` and `rtk-ai/rtk` skills are installed but not part
of the TalentOS build. They must not be used to justify a logo, a slide deck or a Rust pattern in
`src/`. The applicable UI skills are `hallmark`, `design-taste-frontend`, `impeccable`,
`ui-ux-pro-max`, `ui-styling`, `design-system` and `graphify`.

### Where they live

- Installed files: `.agents/skills/<name>/` — **git-ignored**, because it is third-party
  documentation (roughly 3 MB) and `apple-design` redistributes Apple's HIG text, whose licence
  is not the repository's.
- Global copy: `~/.agents/skills/<name>/` — also git-ignored (outside the repository). The
  extended set is installed in both scopes so the skills are available in every OpenCode session,
  not only inside this project.
- Version pin: `skills-lock.json` — **committed**. This is the record of what was installed.

### Restore or update

```bash
# restore the exact pinned set after a fresh clone
npx skills experimental_install

# see what is installed and where
npx skills list

# deliberately move to newer upstream commits (then commit skills-lock.json)
npx skills update
```

Updating is a reviewed change: re-read the diff in `skills-lock.json` and re-run the audit before
committing it.

---

## 2. Which skill applies when

| Work | Skill | Why |
|---|---|---|
| Any UI screen, before it is called done | `unslop` | The pass-by-pass audit that removes generated-UI tells |
| Every major UI phase end | `unslop` audit + `jury` score | Required by `MASTER_SPEC.md` section 4 |
| Public landing page and marketing surfaces | `awwwards`, `landing-page-design` | Art direction, hero composition, honest copy |
| Forms, settings, empty states, error and loading feedback | `apple-design` | Accessibility floor, control sizing, feedback patterns |
| Accessibility review | `apple-design` accessibility lens | Contrast numbers, focus visibility, target sizes, motion settings |
| Designing a new page or screen | `hallmark`, `design-taste-frontend` | Direction first: one system, real product UI, a considered hero, no generated-UI tells |
| Reviewing or polishing a built interface | `impeccable` | Hierarchy, spacing, type, colour, motion, UX copy, accessibility, edge cases |
| Choosing a layout, palette, font pairing or chart form | `ui-ux-pro-max` | Searchable local design data, scored against the product type |
| Building with shadcn/ui + Tailwind | `ui-styling` | Component, form, table, dialog and responsive-layout craft |
| Defining or auditing tokens | `design-system` | Primitive → semantic → component token architecture |
| Architecture or file-relationship question | `graphify` | Codebase knowledge graph; use before guessing at structure |

**Order of use for UI work:** `hallmark` or `design-taste-frontend` for direction, `ui-ux-pro-max`
for references, `ui-styling` and `design-system` for implementation, `impeccable` for the pass, then
the `unslop` audit and `jury` score. `unslop` and `jury` remain the gate; the others are inputs.

`apple-design` is written for Apple platforms. TalentOS is a web application, so its
**platform-convention** guidance (tab bars, sheets, safe areas, Liquid Glass) does **not** apply.
Its accessibility, interaction-feedback and content-writing guidance does, and that is how it is
used here. Do not cite it to justify iOS-style chrome in a web dashboard.

`figma-designer` is installed but idle: there is no Figma MCP connection, so no design work
happens in Figma. It is kept in the lockfile so the set stays complete.

---

## 3. Rules taken from the skills

These are binding for this codebase. They are condensed from the skill files so an agent does not
have to re-read 3 MB every iteration; the skills remain the authority when a case is unclear.

### 3.1 Direction first

Before a screen is built, write five short lines and keep them in the design system document
(task 0.6 in `docs/LOOP_STATE.md`):

- **Product** — what it does, for whom, in one plain sentence.
- **Character** — two or three concrete words. `Clean`, `modern`, `sleek`, `minimal` and
  `premium` are banned as descriptions because they fit every template.
- **World** — the place or material the product belongs to; it sets the neutral tint and accent.
- **Moments** — the one or two places that carry real color and craft.
- **Signature** — one small detail only this product would have, used consistently.

The direction decides palette tint, type and visual. Habit does not.

### 3.2 Spacing

- Everything on a 4px grid. Approved steps: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128.
- No one-off values (`mt-[13px]`, `py-[11px]`). No arbitrary Tailwind spacing.
- Same thing, same size: one row height per list, one padding per card type.
- Space inside a group is smaller than space between groups.
- Row heights: 32 compact, 36 default, 40 to 44 touch.
- Padding by density: 16 compact panels and sidebars, 20 to 24 cards, 24 to 32 page edges.
- Navigation is the densest surface: rows 32 to 36, gap 2 to 4, section label 24 above and 8 below.

### 3.3 Color

- One neutral ramp for every surface, tinted toward the product's world, saturation very low.
- App surfaces stay neutral. A background that reads as orange, brown, blue or green has gone
  too far; the world shows in the accent, the charts and the moments.
- Three text roles only: primary, secondary, muted. Muted is meta and captions only, and stays
  near 4.5:1 on its surface.
- One accent, used rarely: primary action, selection, one key figure. It covers a few percent of
  the screen.
- Accent with text on it reaches 4.5:1. Darken the accent or use dark text.
- Borders are hairlines: primary text at 6 to 10% opacity.
- Banned: hue gradients on surfaces, gradient text, colored glows and shadows, radial washes,
  blobs behind content, neon borders, glassmorphism.
- A gradient is allowed only as a small tone shift inside one neutral.
- Semantic color carries meaning only (positive, negative), toned to sit in the ramp.
- Depth on dark comes from surface steps plus hairlines; on light, small neutral shadows.

### 3.4 Icons

- Lucide, one size and one stroke: 16 or 18px at 1.5.
- Icons take their text role's color and never get their own color.
- Fixed icon box width and an 8 or 10px gap so labels align.
- No emoji anywhere in the interface, as icon or decoration.

### 3.5 Copy

- No exclamation marks. No greeting headlines (`Welcome back, Aamir!`). The title names the
  context.
- Short labels: `Search`, not `Search anything...`.
- Sentence case. No uppercase tracked labels (`NAVIGATION` becomes `Navigation`).
- No trailing periods on headlines, labels, buttons or captions. Paragraphs keep theirs.
- No hype words: supercharge, seamless, unlock, magic, revolutionize, game-changing. Do not put
  `AI-powered` on everything.
- No unverifiable claims (`Loved by 10,000+ teams`, `10x faster`). No invented metrics, no fake
  testimonials, no fake logos.
- A change states what it compares to: `+12% vs last month`.
- Numbers in one format, with `tabular-nums`.
- Demo and seed data must look plausible and be clearly identifiable as seed data, never
  presented as real users or real hiring activity.

### 3.6 Type

- One interface family, plus at most one partner (a mono for figures and meta, or a display face
  for large headlines only — never for labels or buttons).
- **Geist** as the interface family, **Geist Mono** for figures, IDs and metadata. Both are
  permitted by `unslop` and by `landing-page-design`; `landing-page-design` bans Inter, so Inter
  is not used.
- Weights 400 and 500, with 600 for rare emphasis. No 700 to 900. No italics.
- Hierarchy from size and color, not weight.
- Sizes resolve to the Tailwind scale. No arbitrary `text-[19px]`.
- Tracking 0 below 16px; `-0.02em` from 40px, `-0.03em` from 56px. Never negative tracking on
  small text.

Named text styles to define once as tokens and reuse, never as loose utilities:

| Style | Size / line height | Weight |
|---|---|---|
| `heading-1` | 60 / 60 | 600 |
| `heading-2` | 48 / 48 | 600 |
| `heading-3` | 36 / 40 | 600 |
| `heading-4` | 30 / 36 | 600 |
| `heading-5` | 24 / 32 | 600 |
| `heading-6` | 20 / 28 | 600 |
| `title-1` | 20 / 28 | 500 |
| `title-2` | 18 / 28 | 500 |
| `title-3` | 16 / 24 | 500 |
| `title-4` | 14 / 20 | 500 |
| `body-1` | 16 / 24 | 400 |
| `body-2` | 14 / 20 | 400 |
| `caption-1` | 14 / 20 | 400 |
| `caption-2` | 12 / 16 | 400 |
| `button-md` | 16 / 24 | 600 |
| `button-sm` | 14 / 20 | 600 |

### 3.7 Layout

- Apps keep real app proportions: shell fills the viewport, sidebar 240 to 280, fluid content
  capped around 1440 to 1600, page as long as its content.
- Never shrink an application into a narrow centered column.
- One primary action and at most one secondary action in a hero.
- Navigation stays quiet: logo, links, one button. Log in is a quiet text link, not a second
  button.
- Mobile stacks in reading order; dense previews get simpler, not zoomed down. No text below
  11px.
- Centered text only for one or two short lines; long headlines align left.

### 3.8 Details

- Nested radius: inner = outer − padding, never below 4. Controls 8 to 10, cards 12 to 16,
  panels 14 to 20. Not everything is a pill.
- Stat cards are a label, a big figure and a change with its comparison. No sparklines, mini bars
  or decorative icons inside them.
- Charts: one main chart is clearly the largest data element; a second data block is a list or
  table, not another equal chart. Muted grid, muted mono labels, one accent for the thing that
  matters.
- Pick chart type by data: trend is a line, comparison is bars, share is one stacked bar, a single
  goal is a progress bar.
- Active state is a small surface step plus a hairline highlight, not a gradient with a glow.
- Hover and focus states exist, stay inside the palette, and focus is visible for keyboard users.
- The logo is the product name in the interface family plus a simple mark. No gradient wordmark,
  no sparkle tile.

### 3.9 Motion

- One easing curve: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Durations: 120 to 180ms for hover, press and toggles; 160 to 220ms for menus and tooltips;
  300 to 500ms for entrances and layout changes; 40 to 60ms stagger, at most six items.
- Enter rise 6 to 12px. Press scale 0.97 to 0.98.
- Transition color, background, border, opacity and transform only, named per property. Never
  `transition-all`. Never animate width, height, top, left, margins or large blurs.
- At most one entrance on load.
- Banned: looping animation that is not live data, shimmer on headings, breathing glows,
  floating elements, parallax, bouncy springs, `hover:scale` on cards.
- Every screen must be complete and readable with motion off and under `prefers-reduced-motion`.

---

## 4. Conflicts between skills, and how they are resolved

| Conflict | Resolution |
|---|---|
| `landing-page-design` bans Inter; `unslop` lists it as acceptable | Inter is not used. Geist is permitted by both and is used instead |
| `landing-page-design` allows a Poppins/Manrope pairing; `unslop` allows at most one partner face | One interface family (Geist) plus Geist Mono for figures and meta only |
| `unslop` targets any product; `apple-design` assumes Apple platforms | Web conventions win for layout and navigation; `apple-design` is used for accessibility, feedback and writing only |
| `awwwards` targets award-seeking marketing sites with heavy motion; TalentOS is a working product | `awwwards` informs the public landing page only. The authenticated app stays quiet and fast |
| `design-taste-frontend`, `hallmark`, `impeccable` and `ui-ux-pro-max` allow gradients, glows, glassmorphism, heavy hero motion and 3D scenes; this codebase bans them | The design system wins. Skills may suggest a direction, but no hue gradient, gradient text, glow, glass effect or looping motion ships. A "dealt moment" is a single quiet transition, not an animation loop |
| `design-taste-frontend` allows stand-in photographs and product renders; TalentOS has no product renders and must not show fake ones | Use real UI, real copy and real figures, or nothing. No stand-in photography and no invented product imagery |
| `ui-ux-pro-max` carries 51 active styles and 194 palettes; using them ad hoc would drift from the design system | Its data is a reference for reasoning, not a source of values. Every colour, space, radius and type value comes from `docs/DESIGN_SYSTEM.md` |
| `rtk-ai/rtk`, `design` and `slides` target Rust, logos and presentations; this is a Next.js product | Not used for this repository's UI. Installed only because the owner asked for the set |

---

## 5. Licensing

| Skill | Licence | Obligation |
|---|---|---|
| `unslop` | CC BY 4.0 | Credit Damir Sokolovsky and link the repository in any copy or adaptation |
| `apple-design` | MIT, except `references/hig/` which is Apple Inc. text | Do not relicense Apple's text; it is not vendored into this repository |
| `awwwards`, `jury` | MIT | Keep the licence notice with any copied code |
| `landing-page-design`, `figma-designer` | MIT | None required |
| `hallmark`, `design-taste-frontend`, `ui-ux-pro-max`, `ui-styling`, `design-system`, `banner-design`, `brand`, `design`, `slides` | MIT | Keep the licence notice with any copied code |
| `impeccable` | Apache-2.0 | Keep the licence and NOTICE with any copied code |
| `graphify`, `code-simplifier`, `design-patterns`, `issue-triage`, `pr-triage`, `rtk-tdd`, `rtk-triage`, `tdd-rust` | Apache-2.0 (reported by the GitHub licence API; the installed skill folders carry no licence file of their own) | Keep the licence notice with any copied code |

Because `unslop` is CC BY 4.0, the design system document and the README credit it once the
design system is written.

---

## 6. Running the audit

At the end of every major UI phase, and before a UI task is marked done:

1. Run the `unslop` audit over the changed screens and list every sign found, with where it lives.
2. Fix in pass order: spacing, color, icons, copy, type, layout, details, visuals, motion.
3. Re-check against the `unslop` checklist at the end of its `SKILL.md`.
4. Record the audit result and any remaining accepted deviation in `docs/LOOP_STATE.md`.

A screen is not done because it compiles. It is done when the audit is clean or its remaining
findings are written down and accepted.
