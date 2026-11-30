# AGENTS.md

TalentOS is a two-sided AI recruitment platform: Next.js App Router, TypeScript strict, Tailwind,
shadcn/ui, Supabase (PostgreSQL, Auth, Storage). Two developers work in parallel with AI agents.
`docs/MASTER_SPEC.md` is the product source of truth.

## Read first, every iteration

1. `docs/collaboration/COLLABORATION.md` — branch flow, sync, migrations, requests, merge rules.
2. `TEAM_OWNERSHIP.md` — who owns what, and the protected file list.
3. `docs/collaboration/REQUESTS.md` — open requests. Aamir's agent handles open ones addressed to
   `aamir` before starting new work.
4. Your own state file: `docs/LOOP_STATE.md` (Aamir) or `docs/AHMED_STATE.md` (Ahmed).

## Before any work

- Run `git status` and `git branch --show-current`. Confirm you are on your own branch.
  Aamir works on `aamir`, Ahmed on `ahmed`. Never work on the other's branch, and never on `main`.
- If the working tree is dirty with unverified work, finish and verify it first.
- If the last iteration's verification failed, fixing it is this iteration's task.
- If `main` has new commits, sync before continuing.

## Each iteration

Do **one** task, small enough to finish and verify in a single iteration. If it is too large,
split it in your state file and do the first part.

Then: implement → verify → commit → update your state file → stop.

Never mark a task done that you have not verified. Record only what you actually ran and saw.

## Do not

- Edit a protected file listed in `TEAM_OWNERSHIP.md`. Write a request instead.
- Write to `supabase/migrations/`. Propose under `supabase/proposed-migrations/` and raise a
  request.
- Edit or delete an applied migration. Add a new one.
- Edit the other developer's state file, or the other developer's feature paths.
- Merge to `main`, force-push, rewrite shared history, or delete a branch. The one exception is
  Aamir's agent executing the documented phase gate in `docs/LOOP_STATE.md` task 2.7.
- Commit `.env` files, keys, tokens or credentials — including inside `.md` files.
- Invent data, metrics, testimonials, endpoints, test results, commit hashes or deploy URLs.
- Substitute a mock database or fake API to make something appear to work.
- Ship a dead button, a placeholder endpoint or a hardcoded dashboard statistic.

## Design rules

The interface must not look generated. Binding rules — spacing, colour, icons, copy, type,
layout, detail and motion — are condensed in `docs/DESIGN_SKILLS.md`. Resolved values — colour
ramp, text styles, spacing steps, radius, shadows, motion tokens and component rules — live in
`docs/DESIGN_SYSTEM.md`. Follow both, and do not invent a value that is not in the design system.

- One interface typeface (Google Sans Flex, self-hosted via `next/font`) plus Geist Mono for
  figures. No Inter, no italics, no weights above 600.
- One warm cream stage (`#F8F4EE`), espresso text and one burnt-orange accent. No gradient text,
  glows, glassmorphism or emoji icons. The marketing hero gradient is the single sanctioned hue
  gradient; every other surface is flat.
- Everything on a 4px grid. Use the shared tokens; never invent values.
- Use `src/components/ui/` primitives. Do not create a second button.
- For every UI task, load `ui-ux-pro-max`, `impeccable` and `unslop` (plus `ui-styling` and
  `design-system` while implementing). They inform direction and review; `docs/DESIGN_SYSTEM.md`
  values win, and the Unslop audit is the gate.
- A UI task is not done until the Unslop audit (`docs/DESIGN_SKILLS.md` section 6) has run.

## Token-efficient tooling

`rtk` and `graphify` are installed and registered with OpenCode. Use them; do not read raw output
and whole trees when one of these answers the question.

- Route shell-heavy work through `rtk`: `rtk git status`, `rtk git diff`, `rtk npm test`,
  `rtk npm run lint`, `rtk npm run build`, `rtk grep`. The OpenCode plugin rewrites Bash
  automatically once OpenCode is restarted; `rtk gain` reports what it saved. If a filtered view
  hides the line you need, run `rtk bypass <command>` for the raw output.
- Answer architecture and file-relationship questions with `graphify` before opening many files:
  `graphify query "<question>"`, `graphify explain "<node>"`, `graphify path "<A>" "<B>"`,
  `graphify god-nodes`, `graphify affected "<node>"`. Rebuild after code changes with
  `graphify update .` (or a full `graphify extract . --code-only`). `graphify-out/` is git-ignored.
  Doc and paper extraction needs an LLM provider; with `AI_PROVIDER=none`, code-only is the mode.
- Neither tool changes source and neither replaces verification: when a compressed or derived
  result is ambiguous, read the real file and cite it.

## AI rules

- AI assists; it never auto-rejects a candidate and never submits an application without explicit
  candidate consent.
- Never use protected attributes (age, gender, ethnicity, religion, disability) in matching.
- AI must degrade gracefully to deterministic matching when a provider is unavailable.

## When blocked

If a task needs a human — credentials, an external account, a GitHub or Vercel action, or a
decision only the owner can make — record the exact required action in your state file under
`BLOCKED` and stop. Do not invent the answer and do not work around it.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
