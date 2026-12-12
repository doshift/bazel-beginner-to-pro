# UX Redesign (Learning Path on SvelteKit + shadcn-svelte) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Bazel Mastery Workbench as a leveled beginner → pro learning path with real URLs, role recommendations, ⌘K search and accessible shadcn-svelte components, keeping all teaching content, labs and videos.

**Architecture:** SvelteKit with adapter-static, every route prerendered. Content stays in typed data modules under `src/lib/data`; pure helpers (navigation, progress parsing, search index) are unit-tested; thin rune-based stores wrap `localStorage` on the client only. Routes compose shared components (`LabRenderer`, `VideoPlayer`, `GateQuiz`, `CodeBlock`) so the same lab or video renders on topic pages, full-page routes and drill reveals.

**Tech Stack:** SvelteKit 3.x, Svelte 5 runes, TypeScript strict, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), shadcn-svelte (bits-ui), `@lucide/svelte`, `mode-watcher`, `svelte-sonner` (via shadcn Sonner), `marked`, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-ux-redesign-design.md`

## Global Constraints

- Fully static: no server code; `export const prerender = true` in `src/routes/+layout.ts`; dynamic routes export `entries()`.
- Hosted locally only, served at root: no `paths.base`, no deploy config.
- Keep `localStorage` key `bazel-48h-sprint-v2` and existing sprint step IDs as topic IDs. Role key: `bazel-mastery-role`.
- All `localStorage`, canvas, `requestAnimationFrame`, `speechSynthesis`, `MediaRecorder` access is browser-only (`browser` from `$app/environment` or inside `onMount`/`$effect`).
- Roles never hide content; topic order is fixed everywhere; "recommended first" sorting only on `/labs`, `/patterns`, `/videos`, `/drills` index pages.
- Dark theme default with light/dark toggle; `--primary` = `#4c9aff`; diagrams stay dark on a dark canvas card in both themes.
- Do not rewrite teaching text or change `hands-on-lab/`.
- The 12 C4/UML diagrams listed in the spec section "C4 and UML diagrams with Svelte Flow + ELK" use `@xyflow/svelte` ^2.1 + `elkjs` ^0.12 (ELK lazily imported); the Internals stack/directory-tree SVGs and the 14 pattern diffs stay SVG.
- Replace hardcoded counts with data lengths.
- Correct gate-quiz answer marks the topic complete (idempotent, toast "Topic complete"); a wrong answer never un-marks.
- `npm run check`: 0 errors and zero `a11y_click_events_have_key_events` / `a11y_no_static_element_interactions` warnings.

## Review Focus

1. **Corrupt or stale `localStorage`** (non-JSON, non-array, IDs that no longer exist): app loads, bad data ignored, unknown IDs never counted toward progress. → tests in Task 3.
2. **Deep link / reload of any route** (`/learn/d1-b3-caching-bwob`, `/videos/merkle-avalanche-video`) with saved progress: renders without hydration errors; unknown IDs (`/learn/nope`) give a 404 page, not a blank screen. → load-function tests in Task 2; manual check in Task 14.
3. **Leaving a page mid-video, mid-narration or mid-recording**: animation stops, speech is cancelled, and no `.webm` download fires later. → cleanup step and manual check in Task 9.
4. **Keyboard-only use of diagrams**: Tab reaches each clickable node, Enter/Space selects it, focus ring visible. → `activateOnKey` test in Task 5; svelte-check gate in Task 6.
5. **Answering a quiz correctly on an already-completed topic, or switching topic/drill mid-interaction**: topic stays complete; quiz selection and drill timer reset on switch. → `markDone` idempotence test in Task 3; reset behaviour in Tasks 7 and 10.

---

## File Structure

```
svelte.config.js            adapter-static, vitePreprocess
vite.config.ts              sveltekit(), tailwindcss(), vitest config
components.json             shadcn-svelte config
src/app.html
src/app.css                 Tailwind import, shadcn theme tokens (dark default), .diagram-canvas
src/routes/
  +layout.ts                prerender = true
  +layout.svelte            shell: TopBar, AppSidebar, Sonner, ModeWatcher, CommandSearch
  +page.svelte              home
  learn/[topicId]/+page.ts|.svelte
  labs/+page.svelte, labs/[labId]/+page.ts|.svelte
  videos/+page.svelte, videos/[videoId]/+page.ts|.svelte
  patterns/+page.svelte, patterns/[patternId]/+page.ts|.svelte
  drills/+page.svelte, drills/[drillId]/+page.ts|.svelte
  toolkit/+page.svelte
  hands-on/+page.svelte
src/lib/
  types/bazel.ts            + Level, Role, Topic fields
  data/sprint.ts            topics (+ level, roles), SKIP_LIST
  data/patterns.ts          + roles
  data/whiteboard.ts        + roles on drills
  data/levels.ts            LEVELS
  data/labs.ts              LABS meta (moved from VisualLabsView)
  data/videos.ts            VIDEO_ROLES, videoMeta()
  data/lookup.ts            getTopic/getLab/getPattern/getVideo/getDrill
  navigation.ts             ordering, prev/next, level progress, sort by role
  progress.ts               pure parse/serialize helpers
  stores/progress.svelte.ts reactive progress store
  stores/role.svelte.ts     reactive role store
  search.ts                 buildSearchIndex()
  a11y.ts                   activateOnKey()
  utils.ts                  shadcn cn()
  utils/sha256.ts, utils/animationEngine.ts   (moved, unchanged)
  components/ui/*           shadcn generated
  components/               TopBar, AppSidebar, RolePicker, ThemeToggle, CommandSearch,
                            CodeBlock, GateQuiz, RecommendedBadge, LabRenderer,
                            PatternVisualDiff, PatternCard, VideoPlayer, DrillRunner,
                            BazelrcBuilder, TriageCards
  components/labs/*.svelte  10 labs (moved, restyled)
tests colocated: src/lib/**/*.test.ts, src/routes/**/page.test.ts
```

Deleted: `index.html`, `src/main.ts`, `src/App.svelte`, `src/components/*View.svelte`, `src/styles.css` (last, Task 14).

---

### Task 1: Scaffold SvelteKit, Tailwind, shadcn-svelte and Vitest

**Files:**
- Create: `svelte.config.js` (replace), `vite.config.ts` (replace), `components.json`, `src/app.html`, `src/app.css`, `src/routes/+layout.ts`, `src/routes/+layout.svelte` (placeholder), `src/routes/+page.svelte` (placeholder), `src/lib/utils.ts`, `src/lib/smoke.test.ts`
- Move (unchanged): `src/types` → `src/lib/types`, `src/data` → `src/lib/data`, `src/utils` → `src/lib/utils`, `src/components/labs` → `src/lib/components/labs`, `src/components/{CodeBlockView,PatternVisualDiff}.svelte` → `src/lib/components/`
- Delete: `index.html`, `src/main.ts`, `src/App.svelte`, `src/components/*View.svelte`
- Modify: `package.json`, `tsconfig.json`, `.gitignore`

- [ ] **Step 1: Safety snapshot.** The folder is not a git repo. Run `git init && git add -A && git commit -m "chore: snapshot before UX redesign"` so the old views stay recoverable. (Confirmed with the user before execution.)
- [ ] **Step 2: Install deps.** Dev deps: `@sveltejs/kit@^3`, `@sveltejs/adapter-static@^4`, `@sveltejs/vite-plugin-svelte` (latest compatible), `svelte@^5.60`, `vite@^8`, `tailwindcss@^4`, `@tailwindcss/vite@^4`, `vitest`, `@lucide/svelte`, `mode-watcher`, `marked`. Remove nothing else.
- [ ] **Step 3: Config.** `svelte.config.js` uses `adapter-static` (defaults, output `build/`). `vite.config.ts` plugins `[tailwindcss(), sveltekit()]`, `test: { include: ['src/**/*.test.ts'], environment: 'node' }`. `tsconfig.json` extends `./.svelte-kit/tsconfig.json` with `strict: true`. Scripts: `dev: vite dev`, `build: vite build`, `preview: vite preview`, `check: svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`, `test: vitest run`. `.gitignore` add `build`, `.svelte-kit`, `.vite`.
- [ ] **Step 4: shadcn init.** Run `npx shadcn-svelte@latest init` (base color zinc, css `src/app.css`, aliases `$lib/components`, `$lib/utils`, `$lib/components/ui`). Then add: `button card badge tabs accordion collapsible sheet dialog command select radio-group checkbox switch slider progress tooltip breadcrumb separator scroll-area sonner sidebar`. In `src/app.css` set dark tokens on `:root` and `.dark` both dark-first per spec, light tokens under `.light`, `--primary: #4c9aff`; add `.diagram-canvas` (dark bg `#12151a`, rounded, padding, `overflow-x:auto`). Import the old `src/styles.css` from `+layout.svelte` temporarily so moved labs still render.
- [ ] **Step 5: Fix moved imports** in labs, `PatternVisualDiff`, `CodeBlockView` to `$lib/...` paths.
- [ ] **Step 6: Smoke test** `src/lib/smoke.test.ts`: `expect(digestOf('abc').hash).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')`.
- [ ] **Step 7: Verify.** `npm test` PASS; `npm run check` 0 errors; `npm run build` writes `build/index.html`; `npm run dev` shows placeholder page.
- [ ] **Step 8: Commit** `chore: scaffold SvelteKit, Tailwind v4, shadcn-svelte, Vitest`.

### Task 2: Data model — levels, roles, lab/video metadata, lookups and integrity tests

**Files:**
- Modify: `src/lib/types/bazel.ts`, `src/lib/data/sprint.ts`, `src/lib/data/patterns.ts`, `src/lib/data/whiteboard.ts`
- Create: `src/lib/data/levels.ts`, `src/lib/data/labs.ts`, `src/lib/data/videos.ts`, `src/lib/data/lookup.ts`, `src/lib/data/integrity.test.ts`, `src/routes/learn/[topicId]/+page.ts`, `src/routes/learn/[topicId]/page.test.ts`

**Interfaces:**
- Produces (types): `type Level = 1 | 2 | 3 | 4`; `type Role = 'architect' | 'lead' | 'developer'`; `SprintStep` gains `level: Level; roles: Role[]` and is aliased `type Topic = SprintStep`; `PatternEntry` and `WhiteboardDrill` gain `roles: Role[]`.
- Produces: `LEVELS: { id: Level; name: 'Beginner' | 'Intermediate' | 'Advanced' | 'Principal'; summary: string }[]`.
- Produces: `LABS: { id: VisualLabId; title: string; subtitle: string; roles: Role[] }[]` (titles/subtitles from current `VisualLabsView` list, without number prefixes; include `starlark-syntax` and `cache-comparison`).
- Produces: `VIDEO_ROLES: Record<AnimationVideoId, Role[]>`; `videoMeta(id): { id, title, durationSec, roles }` reading `ANIMATION_VIDEOS`.
- Produces (`lookup.ts`): `getTopic(id: string): Topic | undefined`, `getLab`, `getPattern`, `getVideo`, `getDrill` likewise.
- Produces: `learn/[topicId]/+page.ts` → `load({ params })` returns `{ topic }` or throws `error(404, 'Topic not found')`; `entries()` returns all topic IDs. Same pattern is reused in Tasks 8–10 for labs, patterns, videos, drills.

Level mapping (from spec): 1 = `d1-b1-foundations`, `d1-b2-skyframe-dags`; 2 = `d1-b3-caching-bwob`, `d1-b4-starlark-invariants`; 3 = `d2-b1-embedded-platforms`, `d2-b2-make-parity-hil`; 4 = `d2-b3-ai-bep-observability`, `d2-b4-whiteboard-drills`. Role mapping: as listed in the spec's Roles section; tech lead also on `d2-b2`, `d2-b3`.

- [ ] **Step 1: Write failing integrity tests** in `integrity.test.ts`:
  - `every topic patternId resolves` — for each topic, each `patternIds` entry → `getPattern(id)` defined.
  - `every lab link resolves` — each `labLinks[].labId` → `getLab` defined; `LABS.length === 10`.
  - `every videoId resolves` — topics with `videoId` → `getVideo` defined.
  - `every drill labId resolves` — `getLab(drill.labId)` defined.
  - `every pattern diagramKind has a diagram branch` — read `src/lib/components/PatternVisualDiff.svelte` via `fs.readFileSync`; for each pattern, source contains `` kind === '${p.diagramKind}' ``.
  - `levels` — every topic has `level` in 1..4; each level has ≥1 topic; topic IDs unique.
  - `roles are valid` — every `roles` array on topics/patterns/drills/labs/videos ⊆ the three roles.
- [ ] **Step 2: Write failing load test** `page.test.ts`: `load({ params: { topicId: 'd1-b1-foundations' } })` returns topic with that id; `load({ params: { topicId: 'nope' } })` rejects with status 404; `entries()` length equals topic count.
- [ ] **Step 3: Run** `npm test` → FAIL (missing modules/fields).
- [ ] **Step 4: Implement** types, data fields, `levels.ts`, `labs.ts`, `videos.ts`, `lookup.ts`, `+page.ts`.
- [ ] **Step 5: Run** `npm test` → PASS; `npm run check` 0 errors.
- [ ] **Step 6: Commit** `feat: add levels, roles and lookup data with integrity tests`.

### Task 3: Progress, role and navigation logic

**Files:**
- Create: `src/lib/progress.ts`, `src/lib/progress.test.ts`, `src/lib/navigation.ts`, `src/lib/navigation.test.ts`, `src/lib/stores/progress.svelte.ts`, `src/lib/stores/role.svelte.ts`

**Interfaces:**
- Consumes: `SPRINT_STEPS`, `LEVELS`, `Topic`, `Level`, `Role`.
- Produces (`progress.ts`): `PROGRESS_KEY = 'bazel-48h-sprint-v2'`; `parseProgress(raw: string | null, validIds: readonly string[]): string[]`; `serializeProgress(ids: string[]): string`; `withDone(ids: string[], id: string): string[]`.
- Produces (`navigation.ts`): `orderedTopics(): Topic[]` (level asc, then source order); `topicsForLevel(level: Level): Topic[]`; `prevNext(topicId: string): { prev?: Topic; next?: Topic }`; `nextIncomplete(done: readonly string[]): Topic | undefined`; `levelProgress(level: Level, done: readonly string[]): { done: number; total: number }`; `sortRecommended<T extends { roles: Role[] }>(items: T[], role: Role | null): T[]` (stable; recommended first; unchanged when `role` null).
- Produces (stores): `progress` object with `readonly done: string[]`, `isDone(id): boolean`, `toggle(id): void`, `markDone(id): void` (idempotent); loads in browser only, persists on change. `role` object with `value: Role | null`, `set(r: Role | null)`, key `bazel-mastery-role`, ignores invalid stored values.

- [ ] **Step 1: Write failing tests** `progress.test.ts`:
  - `parseProgress(null, ids)` → `[]`; `('not json', ids)` → `[]`; `('{"a":1}', ids)` → `[]`; `('["d1-b1-foundations","gone-id"]', ids)` → `['d1-b1-foundations']`; duplicates removed.
  - `withDone(['a'], 'a')` → `['a']` (idempotent); `withDone([], 'a')` → `['a']`. (`withDone(ids: string[], id: string): string[]` lives in `progress.ts` and backs `markDone`.)
- [ ] **Step 2: Write failing tests** `navigation.test.ts`:
  - `orderedTopics()[0].id === 'd1-b1-foundations'` and last is `'d2-b4-whiteboard-drills'`.
  - `prevNext('d1-b2-skyframe-dags').next.id === 'd1-b3-caching-bwob'` (crosses level); first has no `prev`; last has no `next`.
  - `nextIncomplete(['d1-b1-foundations']).id === 'd1-b2-skyframe-dags'`; all done → `undefined`.
  - `levelProgress(1, ['d1-b1-foundations','gone'])` → `{ done: 1, total: 2 }`.
  - `sortRecommended` with role `'architect'` puts architect items first preserving relative order; `null` returns same order.
- [ ] **Step 3: Run** `npm test` → FAIL.
- [ ] **Step 4: Implement** `progress.ts`, `navigation.ts`, then the two `.svelte.ts` stores (class with `$state`, `browser` guard, `$effect.root` or explicit save in mutators — choose explicit save in mutators).
- [ ] **Step 5: Run** `npm test` → PASS; `npm run check` 0 errors.
- [ ] **Step 6: Commit** `feat: progress, role and navigation logic`.

### Task 4: App shell — top bar, sidebar, theme, role picker, breadcrumbs

**Files:**
- Create: `src/lib/components/TopBar.svelte`, `AppSidebar.svelte`, `RolePicker.svelte`, `ThemeToggle.svelte`, `RecommendedBadge.svelte`, `src/lib/stores/search.svelte.ts`
- Modify: `src/routes/+layout.svelte`

**Interfaces:**
- Consumes: `progress`, `role` stores; `LEVELS`, `topicsForLevel`, `page` from `$app/state`.
- Produces: `RecommendedBadge` props `{ roles: Role[] }` (renders "Recommended for {Role label}" only when `role.value` ∈ roles). `TopBar` exposes a search button that sets a shared `searchOpen` state exported from `src/lib/stores/search.svelte.ts` (`searchUi.open: boolean`) for Task 11.

- [ ] **Step 1: Layout.** shadcn `Sidebar` provider: sidebar ≥1024px, `Sheet` below (shadcn sidebar's built-in mobile mode, breakpoint set to 1024). `ModeWatcher` with `defaultMode="dark"`. `Toaster` (Sonner). Main area: breadcrumb slot + `max-w-4xl` prose container; pages can opt into full width.
- [ ] **Step 2: Sidebar content.** Four `Collapsible` level groups (open by default for the level containing the current route) listing topics in fixed order with ✓ (done) / ● (current route) markers and per-level `x/y`; below, links: Labs, Videos, Patterns, Drills, Toolkit, Hands-on — counts from data lengths.
- [ ] **Step 3: Top bar.** Sidebar trigger, title "Bazel Mastery", search button showing `⌘K`, `RolePicker` (shadcn `Select`: None, Architect, Tech lead, Developer), `ThemeToggle`.
- [ ] **Step 4: Verify.** `npm run check` 0 errors; `npm run dev`: sidebar collapses to sheet at 900px width; theme toggles and persists; role persists across reload.
- [ ] **Step 5: Commit** `feat: app shell with learning-path sidebar, role picker and theme`.

### Task 5: Shared components — CodeBlock, GateQuiz, LabRenderer, PatternVisualDiff, a11y helper

**Files:**
- Create: `src/lib/a11y.ts`, `src/lib/a11y.test.ts`, `src/lib/components/CodeBlock.svelte`, `GateQuiz.svelte`, `LabRenderer.svelte`, `PatternCard.svelte`
- Modify: `src/lib/components/PatternVisualDiff.svelte` (wrap in `.diagram-canvas`, no logic change)
- Delete: `src/lib/components/CodeBlockView.svelte` (update importers to `CodeBlock`)

**Interfaces:**
- Produces: `activateOnKey(fn: () => void): (e: KeyboardEvent) => void` — calls `fn` and `preventDefault()` on `Enter` or `' '`, ignores other keys.
- Produces: `CodeBlock` props `{ filename: string; code: string; variant?: 'neutral' | 'good' | 'bad' }`; copy shows Sonner toast "Copied".
- Produces: `GateQuiz` props `{ question: GateQuestion; onCorrect: () => void }`; shadcn `RadioGroup` + "Check answer" button; shows explanation; resets selection when `question` changes; calls `onCorrect` once per correct check.
- Produces: `LabRenderer` props `{ labId: VisualLabId }`; static map id → component for all 10 labs; renders inside `.diagram-canvas`.
- Produces: `PatternCard` props `{ pattern: PatternEntry }`; Card with severity badge, one-liner, link to `/patterns/{id}`, `RecommendedBadge`.

- [ ] **Step 1: Failing test** `a11y.test.ts`: Enter calls fn and prevents default; Space calls fn; `'a'` does not call fn.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** `activateOnKey`. **Step 4: Run** → PASS.
- [ ] **Step 5: Implement components** above.
- [ ] **Step 6: Verify** `npm run check` 0 errors.
- [ ] **Step 7: Commit** `feat: shared CodeBlock, GateQuiz, LabRenderer and a11y helper`.

### Task 6: Restyle the 10 labs and make diagrams keyboard-accessible

**Files:**
- Modify: all `src/lib/components/labs/*.svelte`

**Interfaces:**
- Consumes: `activateOnKey`, `CodeBlock`, shadcn Button/Tabs/Switch/Slider/Card/Badge.

- [ ] **Step 1: For each lab**, replace global classes (`box`, `two-col`, `btn`, `chip`, `badge`, `toggle-row`, `inspector-bar`, `diagram-toolbar`, …) and inline layout styles with Tailwind utilities and shadcn components. Keep SVG markup, colours and all logic unchanged. Lab-internal `<h1>` headings become `<h3>` (page owns `h1`).
- [ ] **Step 2: Keyboard.** Every element with `onclick` that is not a native button gets `role="button"`, `tabindex="0"`, `aria-label` (node label text), `onkeydown={activateOnKey(handler)}`, and class `svg-focus` (`focus-visible:outline` ring defined in `app.css`). Labels without controls get `for` or become `<span>`.
- [ ] **Step 3: Verify.** `npm run check` → 0 errors and `grep -c "a11y_click_events_have_key_events\|a11y_no_static_element_interactions\|a11y_label_has_associated_control"` on its output is 0. Tab through Lab hash-math in dev: each node focusable, Enter selects.
- [ ] **Step 4: Commit** `refactor: restyle labs with Tailwind/shadcn and add keyboard access`.

### Task 7: Home page and topic page

**Files:**
- Modify: `src/routes/+page.svelte`
- Create: `src/routes/learn/[topicId]/+page.svelte`

**Interfaces:**
- Consumes: `load` from Task 2; `progress`, `role`; `LEVELS`, `topicsForLevel`, `levelProgress`, `nextIncomplete`, `prevNext`; `LabRenderer`, `PatternCard`, `CodeBlock`, `GateQuiz`, `RecommendedBadge`, `VideoPlayer` (Task 9 — until then render a link card to `/videos/{id}`); `SKIP_LIST`, `WHITEBOARD_DRILLS`.

- [ ] **Step 1: Home.** First-visit role prompt card (dismissible; shown while `role.value === null` and not dismissed — dismissal stored in `localStorage` `bazel-mastery-role-dismissed`). Level track (4 steps with `Progress`), "Continue: {nextIncomplete title}" primary button (or "Path complete" state), four level Cards listing topics with ✓, duration, `RecommendedBadge`. Collapsible "What you can skip" from `SKIP_LIST`.
- [ ] **Step 2: Topic page** in spec order: breadcrumb (Level name › title); header (level badge, `durationLabel`, title, `visualGoal`, "Mark complete" toggle button, `RecommendedBadge`); Key ideas; Watch (if `videoId`); Interactive lab(s) (`Tabs` when >1, each with "Open full screen" → `/labs/{id}`); for `d2-b4-whiteboard-drills` a drill list (links to `/drills/{id}`) instead; Anti-patterns as `PatternCard` grid; Try it (`handsOnCmds` as `CodeBlock`); Check your understanding (`GateQuiz` with `onCorrect` → `progress.markDone(id)` + toast `Topic complete — next up: {next title}`); prev/next buttons. Page `<title>` set via `<svelte:head>`.
- [ ] **Step 3: Verify.** Dev: answering correctly marks complete and sidebar ✓ appears; answering correctly again keeps it complete; switching topics resets quiz; reload keeps progress; `/learn/nope` shows 404. `npm run check`, `npm test`, `npm run build` pass.
- [ ] **Step 4: Commit** `feat: learning-path home and topic pages`.

### Task 8: Labs and patterns pages

**Files:**
- Create: `src/routes/labs/+page.svelte`, `src/routes/labs/[labId]/+page.ts`, `+page.svelte`, `page.test.ts`; `src/routes/patterns/+page.svelte`, `src/routes/patterns/[patternId]/+page.ts`, `+page.svelte`, `page.test.ts`

**Interfaces:**
- Consumes: `getLab`, `getPattern`, `LABS`, `PATTERNS`, `sortRecommended`, `orderedTopics`, `LabRenderer`, `PatternVisualDiff`, `CodeBlock`.

- [ ] **Step 1: Failing load tests** (same shape as Task 2): known id returns item; unknown → 404; `entries()` lengths 10 and `PATTERNS.length`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** loads → PASS.
- [ ] **Step 4: Labs index:** Cards grouped under the level of the first topic linking each lab, sorted with `sortRecommended` inside groups. **Lab page:** title, subtitle, "Part of: {topic}" link(s), full-width `LabRenderer`.
- [ ] **Step 5: Patterns index:** search input + category filter chips (shadcn `Toggle`-style Buttons), `PatternCard` grid sorted with `sortRecommended`. **Pattern page:** severity/category badges, title, one-liner, `PatternVisualDiff`, `Tabs` "Anti-pattern" / "Good pattern" each with `CodeBlock` + bullet list, audit `CodeBlock`, "Used in: {topics}" links.
- [ ] **Step 6: Verify** check/test/build pass. **Step 7: Commit** `feat: labs and patterns pages`.

### Task 9: VideoPlayer and videos pages

**Files:**
- Create: `src/lib/components/VideoPlayer.svelte`, `src/routes/videos/+page.svelte`, `src/routes/videos/[videoId]/+page.ts`, `+page.svelte`, `page.test.ts`
- Reference: old views were deleted in Task 1; read them from the snapshot commit, e.g. `git show $(git rev-list --max-parents=0 HEAD):src/components/AnimationStudioView.svelte` (same for `ToolsView`, `WhiteboardView`, `VisualLabsView` in other tasks).

**Interfaces:**
- Consumes: `ANIMATION_VIDEOS`, `renderAnimationFrame`, `videoMeta`, `getVideo`.
- Produces: `VideoPlayer` props `{ videoId: AnimationVideoId; autoplay?: boolean }` (default `false` when embedded on topic pages, `true` on `/videos/[id]`).

- [ ] **Step 1: Failing load test** (known/unknown/entries length 5). **Step 2:** FAIL → implement load → PASS.
- [ ] **Step 3: VideoPlayer.** Port the studio's playback loop, chapter list, speed, narration and `.webm` export unchanged in behaviour. Controls: shadcn Button (play/pause), Slider (seek over `durationSec`), Select (speed), Switch (narration), Button (export). Canvas has `aria-label="{title} animated explainer"`. Chapter list as buttons (jump).
- [ ] **Step 4: Cleanup on destroy** (Review Focus 3): the effect/`onDestroy` cancels `requestAnimationFrame`, calls `speechSynthesis.cancel()`, stops an active `MediaRecorder` and sets a `destroyed` flag so `onstop` does not trigger the download; the export `setTimeout` handle is cleared.
- [ ] **Step 5: Pages.** `/videos`: Cards (title, duration, roles badge, "In topic: …") sorted with `sortRecommended`. `/videos/[id]`: `VideoPlayer autoplay`. Replace the Task 7 link card on topic pages with embedded `VideoPlayer`.
- [ ] **Step 6: Manual check.** Start narration, navigate to another route: speech stops. Start export, navigate away within 2s: no download appears after the video duration. `npm run check/test/build` pass.
- [ ] **Step 7: Commit** `feat: video player and videos pages`.

### Task 10: Drills, toolkit and hands-on pages

**Files:**
- Create: `src/lib/components/DrillRunner.svelte`, `BazelrcBuilder.svelte`, `TriageCards.svelte`; `src/routes/drills/+page.svelte`, `src/routes/drills/[drillId]/+page.ts`, `+page.svelte`, `page.test.ts`; `src/routes/toolkit/+page.svelte`; `src/routes/hands-on/+page.svelte`

**Interfaces:**
- Consumes: `WHITEBOARD_DRILLS`, `DIAGNOSTICS`, `getDrill`, `LabRenderer`, `CodeBlock`, `marked`.
- Produces: `DrillRunner` props `{ drill: WhiteboardDrill }`.

- [ ] **Step 1: Failing load test** (known/unknown/entries length 5) → implement → PASS.
- [ ] **Step 2: DrillRunner:** port timer, checklist (shadcn Checkbox), hidden probes, reveal button; blueprint uses `LabRenderer labId={drill.labId}` (fixes fall-through). Timer, `running`, `revealed` reset when `drill.id` changes; interval cleared on destroy. Header shows `Drill {order}/{WHITEBOARD_DRILLS.length}`.
- [ ] **Step 3: Drills index** Cards sorted with `sortRecommended`; drill page renders `DrillRunner`.
- [ ] **Step 4: Toolkit:** `Tabs` ".bazelrc builder" (port generator logic from old `ToolsView`, controls as Switch/Slider/Input, output `CodeBlock`) and "Triage playbooks" (`TriageCards`).
- [ ] **Step 5: Hands-on:** `import guide from '../../../hands-on-lab/LAB_GUIDE.md?raw'`; render `marked.parse(guide)` with Tailwind `prose` styles (add `@tailwindcss/typography` plugin via `@plugin` in `app.css`); code blocks get a copy button by rendering fenced blocks through `CodeBlock` (split tokens with `marked.lexer`).
- [ ] **Step 6: Verify** check/test/build pass; drill timer resets on switching drills. **Step 7: Commit** `feat: drills, toolkit and hands-on pages`.

### Task 11: ⌘K search

**Files:**
- Create: `src/lib/search.ts`, `src/lib/search.test.ts`, `src/lib/components/CommandSearch.svelte`
- Modify: `src/routes/+layout.svelte`

**Interfaces:**
- Produces: `type SearchItem = { type: 'Topic' | 'Video' | 'Lab' | 'Pattern' | 'Drill' | 'Triage' | 'Page'; title: string; subtitle: string; href: string }`; `buildSearchIndex(): SearchItem[]`.

- [ ] **Step 1: Failing tests:** index contains 8 Topic items with `href` `/learn/{id}`; 10 Lab, 5 Video, `PATTERNS.length` Pattern, 5 Drill items; Triage items link to `/toolkit#triage`; Page items for `/toolkit` and `/hands-on`; all hrefs unique except triage anchors.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3: CommandSearch:** shadcn `Command.Dialog` bound to `searchUi.open`; global `keydown` (⌘K / Ctrl+K) toggles; items grouped by `type`, filter on title + subtitle; Enter → `goto(href)` and close.
- [ ] **Step 4: Verify** in dev: ⌘K opens, typing "merkle" shows the hash lab, topic and video; Enter navigates. **Step 5: Commit** `feat: command palette search`.

### Task 12: FlowDiagram (Svelte Flow + ELK) and C4 pilot

**Files:**
- Create: `src/lib/diagrams/types.ts`, `src/lib/diagrams/layout.ts`, `src/lib/diagrams/layout.test.ts`, `src/lib/diagrams/c4.ts`, `src/lib/diagrams/c4.test.ts`, `src/lib/components/diagram/FlowDiagram.svelte`, `src/lib/components/diagram/DiagramNode.svelte`, `src/lib/components/diagram/GroupNode.svelte`
- Modify: `src/lib/components/labs/LabC4Blueprint.svelte`, `package.json`

**Interfaces:**
- Produces (`types.ts`):
  ```ts
  type Tone = 'neutral' | 'accent' | 'good' | 'bad' | 'warn' | 'purple';
  interface DiagramNode { id: string; label: string; sublabel?: string; tone?: Tone; parent?: string; width?: number; height?: number; selectable?: boolean }
  interface DiagramEdge { id: string; source: string; target: string; label?: string; tone?: Tone; dashed?: boolean; animated?: boolean }
  interface DiagramSpec { id: string; title: string; direction: 'RIGHT' | 'DOWN'; nodes: DiagramNode[]; edges: DiagramEdge[] }
  ```
- Produces (`layout.ts`): `validateSpec(spec): string[]` (error messages; empty = valid: unique node/edge ids, edge endpoints exist, parents exist and are not cyclic); `structureKey(spec): string` (ids, parents, sizes, edge endpoints — excludes tone/sublabel/label text); `nodeSize(node): { width: number; height: number }` (explicit size, else width `max(150, 7.5 * longest line + 32)`, height 44, or 64 with sublabel); `layoutDiagram(spec, elk: { layout(graph: unknown): Promise<any> }): Promise<{ nodes: FlowNode[]; edges: FlowEdge[] }>` — builds an ELK graph (`elk.algorithm: layered`, `elk.direction` from spec, `elk.hierarchyHandling: INCLUDE_CHILDREN`, `elk.spacing.nodeNode: 32`, `elk.layered.spacing.nodeNodeBetweenLayers: 56`, group padding `[top=40,left=16,bottom=16,right=16]`), returns Svelte Flow nodes with positions relative to their parent (`parentId`, children listed after parents), group nodes typed `group`, others `diagram`, `data` carrying label/sublabel/tone/selectable; edges typed per tone/dashed/animated with labels.
- Produces (`FlowDiagram.svelte`): props `{ spec: DiagramSpec; selectedId?: string | null; onSelect?: (id: string) => void; height?: number }` (default height 420). Lazy `import('elkjs/lib/elk.bundled.js')` in `onMount`; re-layout only when `structureKey(spec)` changes; tone/sublabel/label/selection changes patch node `data` without re-layout. Renders a fixed-height placeholder until laid out. `SvelteFlow` with `fitView`, `Controls` (no interactive/lock button), `nodesDraggable={false}`, `nodesConnectable={false}`, `colorMode="dark"`, transparent background; container has `role="img"`-free region with `aria-label={spec.title}`. Node click and Enter/Space on a focused node call `onSelect(id)` for selectable nodes; each node's accessible name contains its label (and sublabel).
- Produces (`c4.ts`): `C4_L1`, `C4_L2`, `C4_L3`, `C4_L4: DiagramSpec` reproducing every text string and connection of the four current SVGs in `LabC4Blueprint.svelte`, with node ids equal to the lab's existing `selectedId` values so its inspector keeps working.

- [ ] **Step 1: Install** `@xyflow/svelte@^2.1` and `elkjs@^0.12` (deps).
- [ ] **Step 2: Failing tests** `layout.test.ts` (real `elkjs/lib/elk.bundled.js` in node): `validateSpec` reports duplicate id, dangling edge, missing parent; `structureKey` unchanged when only tone/sublabel change and changed when an edge is added; `layoutDiagram` on a 3-node chain with `direction: 'RIGHT'` returns 3 nodes with strictly increasing absolute x; on a spec with a group, children positions lie inside the group's width/height and the group precedes its children; edge count preserved. `c4.test.ts`: all four specs pass `validateSpec`; every `selectedId` value used by the lab's inspector exists as a selectable node id.
- [ ] **Step 3: Run** → FAIL. **Step 4: Implement** types, layout, specs → PASS.
- [ ] **Step 5: Components.** `DiagramNode` (tone → border/fill colours matching the current palette: good `#3fb950`, bad `#f85149`, warn `#e3b341`, accent `#4c9aff`, purple `#b392f0`, neutral `#94a3b8`; selected = thicker ring; Handles hidden), `GroupNode` (tinted panel with title at top), `FlowDiagram` as specified. Import `@xyflow/svelte/dist/style.css` in `FlowDiagram`.
- [ ] **Step 6: C4 lab.** Replace the four `<svg>` blocks with `<FlowDiagram spec={C4_Lx} selectedId={selectedId} onSelect={(id) => (selectedId = id)} />`; remove now-unused SVG a11y attributes; inspector/content text unchanged.
- [ ] **Step 7: Verify** `npm test`, `npm run check` (0 errors, 0 warnings), `npm run build` (prerender succeeds; ELK not in the root layout chunk — confirm by checking build output that elk is a separate chunk).
- [ ] **Step 8: Commit** `feat: Svelte Flow + ELK diagram component and C4 pilot`.

### Task 13: Convert the remaining 8 C4/UML diagrams

**Files:**
- Create: `src/lib/diagrams/pipeline.ts`, `cache.ts`, `parity.ts`, `embedded.ts`, `skyframe.ts`, `merkle.ts`, `src/lib/diagrams/specs.test.ts`
- Modify: `LabAiGatedMigration.svelte`, `LabCacheSimulator.svelte`, `LabMakeParityHil.svelte`, `LabEmbeddedToolchains.svelte`, `LabSkyframeDags.svelte`, `LabHashMathMerkle.svelte` (all in `src/lib/components/labs/`)

**Interfaces:**
- Consumes: `DiagramSpec`, `validateSpec`, `structureKey`, `FlowDiagram` from Task 12.
- Produces: one spec per diagram. Static diagrams export constants; state-driven diagrams export pure builders taking the lab's existing state and returning a `DiagramSpec` whose structure is state-independent (only tone/sublabel/label vary): `pipelineSpec(state)`, `cacheLookupSpec(state)`, `PARITY_SPEC`, `EMBEDDED_GOOD_SPEC`, `EMBEDDED_BAD_SPEC`, `dagLayersSpec(state)`, `earlyCutoffSpec(state)`, `merkleSpec(state)` — the exact state parameter types are whatever each lab already holds (pass the lab's existing reactive values; don't change lab logic).

- [ ] **Step 1: Failing tests** `specs.test.ts`: every spec (and every builder called with each lab's initial state plus one changed state) passes `validateSpec`; for each builder, `structureKey` is identical across states; `merkleSpec` marks the changed nodes with tone `bad` exactly when the lab's `changed` flag is true (use the lab's baseline vs edited source); `earlyCutoffSpec` marks the downstream link node pruned (non-`bad`) when only a comment changes.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** spec modules → PASS.
- [ ] **Step 4: Labs.** Replace each listed `<svg>` with `FlowDiagram`, wiring `selectedId`/`onSelect` where the lab had clickable nodes; keep all other markup, text and logic. Leave the Internals lab untouched.
- [ ] **Step 5: Verify** `npm test`, `npm run check` (0/0), `npm run build`; `grep -c "<svg" ` on the six modified labs returns 0.
- [ ] **Step 6: Commit** `feat: Svelte Flow diagrams for activity, deployment and dependency labs`.

### Task 14: Cleanup, docs and final verification

**Files:**
- Delete: `src/styles.css` and its import
- Modify: `README.md`, `CLAUDE.md`

- [ ] **Step 0:** Remove the TEMPORARY prerender 404 allowlist from `vite.config.ts` (all routes now exist; its comment may still say "Task 12"); remove the `.svg-focus`/`.svg-clickable` rules from `app.css` if no longer used.
- [ ] **Step 1:** Remove `styles.css` import; `grep -rn "class=\"\(box\|two-col\|btn\|chip\|toggle-row\)" src` returns nothing; fix any leftovers.
- [ ] **Step 2: README:** new structure (levels, routes), commands incl. `npm test`, counts from current data (10 labs, 5 videos, 14 patterns, 5 drills).
- [ ] **Step 3: CLAUDE.md:** rewrite Commands (add `npm test`) and Architecture (routes, data + lookup, stores, LabRenderer/VideoPlayer reuse, Svelte Flow + ELK diagram specs in `src/lib/diagrams/` vs remaining SVG diagrams, integrity test as guard for cross-references, browser-only rule, progress key).
- [ ] **Step 4: Final verification:** `npm test` all pass; `npm run check` 0 errors and no a11y click/label warnings; `npm run build` prerenders every route (check `build/learn/*/index.html` count = 8, `build/labs/*` = 10, `build/videos/*` = 5). `npm run preview` and at 375px, 768px, 1280px check: home, one topic per level, a lab, a pattern, a video, a drill, toolkit, hands-on, ⌘K, back button, theme toggle, progress after reload, `/learn/nope` 404.
- [ ] **Step 5: Commit** `docs: update README and CLAUDE.md for redesigned app`.
