# Bazel Mastery Workbench — UX Redesign (SvelteKit + Tailwind + shadcn-svelte)

Date: 2026-12-12 · Status: ready for approval

## Intent

The site is used by **technical architects, tech leads and developers** to understand Bazel. It must take each of those three readers **from beginner to pro**. Today the content is organised by *content type* (Sprint / Labs / Patterns / Drills / Tools tabs) and by *day* (Day 1 / Day 2), so a newcomer has to work out the learning order themselves, and nothing is tailored by role.

The redesign reorganises the site around a **leveled learning path**, with modern, accessible components and real URLs, while keeping all existing teaching content and the interactive SVG labs.

## Goals

1. A clear beginner → pro path: four levels, each made of topics, with visible progress and "continue where you left off".
2. Each topic is one page that bundles everything about that concept: explanation, interactive lab(s), anti-pattern comparisons, hands-on commands, and the gate quiz.
3. A role picker (Architect / Tech lead / Developer) that **highlights** what matters most for that role.
4. Easy navigation: real URLs for every topic, lab, pattern and drill; working back button; shareable links; ⌘K command palette searching all content; breadcrumbs.
5. Modern component set (shadcn-svelte) with keyboard and screen-reader support, including keyboard-operable diagram nodes.
6. Responsive from tablet (768px) up to wide desktop; usable on phones for reading.

## Non-goals

- Rewriting the teaching text, adding new labs, patterns or drills.
- Accounts, a backend, or server-side storage. The site stays fully static.
- Changes to `hands-on-lab/`.

## Anti-goals (failure even if it "works")

- Hiding content by role. Roles only reorder and badge; every reader can reach everything.
- Losing existing users' sprint progress.
- Visual polish that crowds out the diagrams. The labs remain the centrepiece of each topic.
- Heavy motion. Use transitions only where they clarify state (expand/collapse, sheet open).

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| A | Restyle the current 5-tab structure in place | Cheapest; does not create a learning path, so a beginner still has no clear order. |
| B | Restructure around a learning path, staying on Svelte + Vite with bits-ui primitives and hand-written CSS | Gets the path and accessibility; fewer ready-made components, more custom styling. |
| **C (chosen)** | **B's restructure, migrated to SvelteKit + Tailwind CSS v4 + shadcn-svelte** | Most polished, maintained component set and file-based routing; costs restyling every component (6 views, 10 labs, shared pieces) and a framework migration. |

The user chose **C**.

## Stack (builder's starting point; versions current as of 2026-12-12)

- SvelteKit 3.x with `@sveltejs/adapter-static`. Every route is prerendered (`export const prerender = true` at the root layout; dynamic routes enumerate their IDs via `entries()`). No server code.
- Svelte 5 (runes), TypeScript strict, Vite 8.
- Tailwind CSS v4 via `@tailwindcss/vite`.
- shadcn-svelte (bits-ui underneath) for components; `@lucide/svelte` for icons; `mode-watcher` for theme.
- Keep `npm run dev | build | preview | check`. `build` outputs to `build/` (adapter-static default); update `.gitignore`.
- **Hosting (user decision):** local only, via `npm run dev` or `npm run preview`. Served at the root path, so no `paths.base`; no deploy config, 404 page or trailing-slash tuning needed. Prerendering is kept so `build/` can also be opened by any local static server.

The existing Vite SPA files (`index.html`, `src/main.ts`, `src/App.svelte`, and the six tab views: Sprint, Animation Studio, Labs, Patterns, Whiteboard, Tools) are replaced. `src/data/*`, `src/types/bazel.ts`, `src/utils/sha256.ts`, `src/utils/animationEngine.ts`, `CodeBlockView`, `PatternVisualDiff` and the 10 lab components move into `src/lib/`.

Current inventory (as of 2026-12-12 14:31): 10 labs (`c4-blueprint`, `internals-structure`, `starlark-syntax`, `skyframe-dags`, `cache-bwob`, `hash-math-merkle`, `cache-comparison`, `embedded-toolchains`, `make-parity-hil`, `ai-gated-migration`), 5 animated videos (`AnimationVideoId`), 14 patterns, 5 drills, 5 triage cards.

## Information architecture

### Levels and topics

Each existing sprint step becomes a **topic**, keeping its ID. The eight topics are grouped into four levels:

| Level | Topics (existing step IDs) |
|---|---|
| 1 · Beginner | `d1-b1-foundations` (mental model, C4, layout) · `d1-b2-skyframe-dags` (Skyframe, DAGs, queries) |
| 2 · Intermediate | `d1-b3-caching-bwob` (caching, AC/CAS, hash math) · `d1-b4-starlark-invariants` (Starlark, depsets, rules) |
| 3 · Advanced | `d2-b1-embedded-platforms` (platforms, cross-compile, license sandbox) · `d2-b2-make-parity-hil` (Make migration, parity, SIL/HIL) |
| 4 · Principal | `d2-b3-ai-bep-observability` (BEP, gated AI agents) · `d2-b4-whiteboard-drills` (5 timed drills) |

Add `level: 1 | 2 | 3 | 4` to `SprintStep` (rename the type to `Topic` if convenient; keep the IDs). Day/block labels and "48-hour" framing move to secondary text, e.g. "~1.5 hrs". The **Skip list** becomes a collapsible "What you can skip" note on the home page.

### Roles

Add `roles: ('architect' | 'lead' | 'developer')[]` to topics, labs and patterns, meaning "recommended for". Initial mapping (builder may refine and should note changes):

- **Developer:** foundations, Skyframe/queries, caching & hash math lab, Starlark; all `structure` and `starlark` patterns; hands-on commands.
- **Tech lead:** caching, Starlark, Make migration, BEP/AI; `caching`, `testing-ci`, `migration-ai` patterns; `.bazelrc` builder and triage playbooks.
- **Architect:** foundations (C4), Skyframe, embedded platforms, Make migration, AI ROI, whiteboard drills; `platforms` and `migration-ai` patterns.

The selected role is stored in `localStorage` (`bazel-mastery-role`). With no role chosen, nothing is badged. Recommended items show a "Recommended for {role}" badge. Role never removes items.

*Builder's call (from review):* **topic order is fixed everywhere** (sidebar, level cards, "Continue", previous/next), because the beginner → pro sequence is the point. Role-based "recommended first" sorting applies only to the index pages `/labs`, `/patterns`, `/videos` and `/drills`. Videos and drills also get `roles` tags; the toolkit is recommended for tech leads.

### Routes

| Route | Content |
|---|---|
| `/` | Home: role picker (first visit prompts with a dismissible card), level track with per-level progress, "Continue: {next incomplete topic}", level cards listing their topics, "What you can skip". |
| `/learn/[topicId]` | Topic page (see below). |
| `/labs` and `/labs/[labId]` | Lab index (cards grouped by level of the first topic that links each lab) and full-page lab. |
| `/videos` and `/videos/[videoId]` | Animation Studio: video index and player page (canvas playback, narration, `.webm` export) for the 5 animated explainers. |
| `/patterns` and `/patterns/[patternId]` | Pattern index with category filter and search; pattern detail = visual diff, bad/good tabs with code, audit command. |
| `/drills` and `/drills/[drillId]` | Whiteboard drills with timer, checklist, hidden probes, reveal blueprint. |
| `/toolkit` | `.bazelrc` builder and triage playbooks (current Tools view), as two tabs. |
| `/hands-on` | Renders `hands-on-lab/LAB_GUIDE.md` content (imported at build time) with copyable commands. |

### Layout shell

- **Top bar:** logo, ⌘K search trigger, role picker (select), theme toggle.
- **Left sidebar (≥1024px):** the learning path: four collapsible level groups listing topics with done ✓ / current ● markers; below it, links to Labs, Patterns, Drills, Toolkit, Hands-on. Under 1024px the sidebar becomes a shadcn `Sheet` opened from a menu button.
- **Content area:** breadcrumbs (Level › Topic), max readable width for prose; diagrams may use full content width.

### Topic page (`/learn/[topicId]`)

Top to bottom:

1. Header: level badge, duration, title, one-line goal (`visualGoal`), "Mark complete" toggle, role badge if recommended.
2. **Key ideas:** `keyTakeaways` as a short list.
2a. **Watch (if the topic has `videoId`):** the animated explainer embedded in a card, with a link to `/videos/[videoId]`. Watching comes before the hands-on lab: see the concept, then play with it.
3. **Interactive lab(s):** each linked lab embedded inline in a card, with an "Open full screen" link to `/labs/[labId]`. If several, use shadcn `Tabs` to switch.
4. **Anti-patterns:** each linked pattern as a compact card (title, severity, one-liner) opening the pattern page; or an `Accordion` that expands to the visual diff.
5. **Try it (hands-on):** `handsOnCmds` as copyable code blocks, if any.
6. **Check your understanding:** the gate quiz (`RadioGroup` + "Check" button + explanation).
7. Footer: previous / next topic buttons across level boundaries.

The whiteboard topic (`d2-b4-whiteboard-drills`) shows the list of drills in place of section 3.

### Progress

- Keep the existing `localStorage` key `bazel-48h-sprint-v2` and step IDs, so current users keep their progress.
- Guard all `localStorage` access for prerendering (`browser` from `$app/environment`).
- **Quiz completes the topic (user decision):** answering the gate quiz correctly marks the topic complete automatically, with a toast ("Topic complete: next up …"). The manual "Mark complete" toggle stays, so readers can skip ahead or un-mark a topic. A wrong answer never un-marks a topic.
- Level is "complete" when all its topics are complete. No locking: every level is open at all times.

### Search (⌘K)

shadcn `Command` dialog over a static index built from data files: topics, videos, labs, patterns (title + one-liner), drills, triage cards, toolkit. Results grouped by type; Enter navigates. Opens with ⌘K / Ctrl+K and from the top-bar button.

## Components

Use shadcn-svelte: Button, Card, Badge, Tabs, Accordion, Collapsible, Sheet, Dialog, Command, Select, RadioGroup, Checkbox, Switch, Slider, Progress, Tooltip, Breadcrumb, Separator, ScrollArea, Sonner (copy confirmation). Restyle `CodeBlockView` as a Card with copy button and toast.

## Labs and diagrams

- Keep every lab's content and SVG drawings. Replace the surrounding markup and global classes (`box`, `two-col`, `btn`, …) with Tailwind + shadcn components; delete `styles.css` once unused.
- **Keyboard access:** every clickable SVG `<g>` gets `role="button"`, `tabindex="0"`, an `aria-label`, Enter/Space handling and a visible focus ring. Fixes the current a11y warnings.
- **Theme:** diagrams keep their dark palette and sit on a dark "canvas" card in both light and dark themes (like a code block). Converting SVG colours to theme tokens is out of scope.
- Labs stay prop-less, as today, so they can be embedded in topics, full-page lab routes and drill reveals.
- Replace hardcoded counts ("Visual Labs (8)", "Drill n/5") with lengths from data.

## C4 and UML diagrams with Svelte Flow + ELK (user decision, added 2026-12-12)

The user asked for C4 and UML-style diagrams to use **Svelte Flow** (`@xyflow/svelte` 2.x) with **ELK** (`elkjs` 0.12) automatic layout. This supersedes "keep every lab's SVG drawings" for these 12 diagrams:

| Lab | Diagrams |
|---|---|
| C4 blueprint | L1 System Context, L2 Containers, L3 JVM Components, L4 Skyframe Phases |
| AI gated migration | Gated AI migration pipeline (activity) |
| Cache simulator | Combined cache lookup decision tree (activity) |
| Make parity / HIL | Make-to-Bazel migration & parity architecture (component/deployment) |
| Embedded toolchains | Good toolchain architecture; anti-pattern broken setup (deployment) |
| Skyframe DAGs | Three Bazel DAG layers; Skyframe early-cutoff simulator (dependency) |
| Hash math | 4-layer SHA-256 Merkle tree & action digest (dependency/tree) |

**Stay hand-drawn SVG:** "What Bazel is written in" stack and the two directory-tree pictures (Internals lab), and all 14 pattern visual diffs.

Behaviour:
- Each diagram is data (nodes with label, optional sub-label, tone good/bad/warn/neutral/accent/purple, optional parent group; edges with optional label/tone/dashed/animated), rendered by one shared `FlowDiagram` component. ELK `layered` algorithm, direction per diagram, nested groups supported.
- All text and connections in today's drawings are preserved; layout is automatic (hand-placed positions are not reproduced).
- Labs keep their interactivity: clicking a node selects it (same inspector behaviour), and lab state drives node tone/sub-label. Changing only tone/sub-label must not re-run layout.
- Fit to view, zoom controls, pan; nodes not draggable or connectable. Keyboard: nodes focusable, Enter/Space selects, each node has an accessible name containing its label.
- Dark diagram canvas in both themes (as before).
- ELK loads lazily (dynamic import) only when a diagram mounts; layout runs in the browser after mount; a fixed-height placeholder prevents layout shift during prerender/hydration.

## Animation Studio

- Keep `animationEngine.ts` and the five videos unchanged in behaviour. Split the current `AnimationStudioView` into a reusable `VideoPlayer` (one video: canvas, play/pause/seek, narration toggle, export) used on `/videos/[videoId]` and embedded on topic pages, plus the `/videos` index.
- All canvas, `requestAnimationFrame`, `speechSynthesis` and `MediaRecorder` use stays inside `onMount` / browser-only code, so prerendering never touches them. Navigating away stops playback and narration.
- Player controls are shadcn Buttons/Slider with keyboard support; the canvas gets an `aria-label` describing the video.
- Videos appear in the sidebar ("Videos" link), in ⌘K search, and carry role tags.

## Theme

Dark by default, with a light/dark toggle (`mode-watcher`), using shadcn's neutral/zinc base with the current accent blue (`#4c9aff`) as `--primary`. Fonts: system sans for UI; monospace stack as today for code.

## Data integrity

Today wrong IDs fail silently (see CLAUDE.md). Add Vitest and one test file that asserts:
- every `patternIds` / `labLinks.labId` / `videoId` / drill `labId` resolves;
- every pattern `diagramKind` has a branch in `PatternVisualDiff` (check against an exported list of handled kinds);
- every topic has a `level` and the four levels are non-empty.

Add `npm test` to scripts.

## Verification

- `npm run check`: 0 errors, and no `a11y_click_events_have_key_events` / `a11y_no_static_element_interactions` warnings.
- `npm test` passes; `npm run build` prerenders every route.
- Manual pass at 375px, 768px, 1280px widths: home, a topic per level, a lab, a pattern, a drill, toolkit, ⌘K search, back button, theme toggle, progress persists across reloads.

## Docs to update afterwards

`README.md` (structure, commands) and `CLAUDE.md` (architecture section is rewritten by this change).

## Left to the builder

- Exact visual styling within shadcn defaults, spacing, and icon choices.
- File layout under `src/lib/` and route-level component split.
- Whether pattern cards on the topic page use an accordion or link-out cards.
- Refinements to the role mapping (record them in the data file).
