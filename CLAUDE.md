# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static SvelteKit 3 + Tailwind v4 + shadcn-svelte app that teaches Bazel as a 4-level learning path, plus a small standalone C++ Bazel/Make project in `hands-on-lab/` that the lessons point learners at. There is no backend: every route is prerendered by `adapter-static` into `build/`.

## Commands

Node 22 is required (`.nvmrc`; run `nvm use`).

```bash
npm install
npm run dev       # Vite dev server
npm run build     # prerender all routes to build/
npm run preview   # serve build/
npm run check     # svelte-kit sync + svelte-check (expect 0 errors, 0 warnings)
npm test          # vitest run (src/**/*.test.ts, node environment)
npx vitest run src/lib/navigation.test.ts   # single test file
```

Hands-on lab (run from `hands-on-lab/`; `LAB_GUIDE.md` says `bazelisk`, plain `bazel` also works):

```bash
bazel test //...
bazel test //app:ecu_test     # single test
bazel run //app:ecu_sim
make && ./build/ecu_sim       # legacy Make build of the same binary, kept for parity lessons
make clean
```

## Architecture

**Config and imports.** SvelteKit 3 reads its config from `vite.config.ts` (no `svelte.config.js`). App code uses `#lib/...` subpath imports (the `imports` field in `package.json`), not `$lib`. The browser guard is `import { browser } from '$app/env'`. The only deliberate build override is `build.chunkSizeWarningLimit`, raised for the lazily loaded elkjs chunk.

**Routes and prerendering.** `src/routes/+layout.ts` sets `prerender = true`. Each dynamic route (`learn/[topicId]`, `labs/[labId]`, `videos/[videoId]`, `patterns/[patternId]`, `drills/[drillId]`) has a `+page.ts` that exports `entries()` built from the data arrays, plus a `load` that 404s on unknown IDs. A new data item is therefore prerendered automatically, and a dynamic route that is missing from `entries()` fails the build. The shell (`AppSidebar`, `TopBar`, `CommandSearch`, `RolePicker`, `ThemeToggle`) lives in the root `+layout.svelte`.

**Data and lookup.** Content lives in `src/lib/data/*.ts` (topics in `sprint.ts`, `levels.ts`, `labs.ts`, `patterns.ts`, `whiteboard.ts`, `videos.ts`), typed by `src/lib/types/bazel.ts`. Cross-references are plain string IDs resolved through `src/lib/data/lookup.ts` (`getTopic`, `getLab`, `getPattern`, `getDrill`, `getVideo`). Lab bodies are Svelte components in `src/lib/components/labs/`; `LabRenderer.svelte` maps a lab ID to its component, and the same renderer is used by `/labs/[labId]`, topic pages and whiteboard drills. `VideoPlayer.svelte` is likewise shared by `/videos/[videoId]` and topic pages; all canvas, `requestAnimationFrame`, `speechSynthesis` and `MediaRecorder` use stays inside `onMount`/browser-only code so prerendering never touches it. Videos come from `src/lib/utils/animationEngine.ts`.

**Pure helpers vs stores.** Logic is in plain `.ts` modules with colocated tests (`navigation.ts`, `progress.ts`, `search.ts`, `breadcrumbs.ts`, `patterns.ts`, `learn.ts`, `bazelrc.ts`, `a11y.ts`). Reactive state is in `src/lib/stores/*.svelte.ts` (progress, role, search, mounted), which wrap those helpers; keep new logic in the pure module and the store thin.

**Hydration guard.** Progress and role are read from `localStorage` when the store is constructed, so the first client render can differ from the prerendered HTML. UI that depends on them must render only when `mounted.value` (`stores/mounted.svelte.ts`, set by the root layout in `onMount`) is true, otherwise hydration mismatches.

**Progress persistence.** Progress is stored under `localStorage` key `bazel-48h-sprint-v2` as topic IDs (`PROGRESS_KEY` in `src/lib/progress.ts`). Never rename or change a topic ID in `data/sprint.ts`; it silently drops that user's progress. Unknown stored IDs are filtered on load.

**Diagrams.** The 12 C4/UML-style diagrams are declarative specs in `src/lib/diagrams/*.ts` (`DiagramSpec` in `types.ts`: nodes with tone/group, edges). `src/lib/components/diagram/FlowDiagram.svelte` renders any spec with Svelte Flow, laying it out with ELK (`diagrams/layout.ts`). ELK is imported dynamically on mount, so it never runs during prerender, and a fixed-height placeholder avoids layout shift. Layout re-runs only when `structureKey(spec)` changes; changing just node tone or sub-label (lab state driving the diagram) must not relayout, which is why `patchNodeData`/`patchEdgeData` exist. Node sizes are explicit (`nodeSize`) because ELK needs them before rendering; `validateSpec` rejects bad specs (checked in `specs.test.ts`). The Internals lab pictures and the 14 `PatternVisualDiff.svelte` diagrams are still hand-drawn inline SVG; their clickable `<g>` nodes use the `.svg-clickable`/`.svg-focus` helpers in `src/app.css`.

**Cross-references the type checker does not cover.** `src/lib/data/integrity.test.ts` is the guard: it checks that every topic `patternIds`, `labLinks.labId` and `videoId` and every drill `labId` resolves, that every pattern `diagramKind` has a `kind === '...'` branch in `PatternVisualDiff.svelte` (it reads the file source), that levels are valid and non-empty, that IDs are unique, and that roles are valid. When adding content, run `npm test`; do not add hardcoded counts in the UI (derive them from the arrays). `handsOnCmds` in `data/sprint.ts` and `LAB_GUIDE.md` name real targets in `hands-on-lab/`; keep them in sync.

**Hash math lab.** `src/lib/utils/sha256.ts` is a hand-written synchronous SHA-256 so `LabHashMathMerkle.svelte` can recompute a Merkle tree inside `$derived`. The digests are real; the REAPI serialization and compiler output around them are simplified simulations. `docs/CACHING_HASH_MATH.md` explains the same pipeline.

**Styling.** Tailwind v4 and shadcn tokens in `src/app.css`; UI primitives are in `src/lib/components/ui/`. Dark is the default theme (`mode-watcher`), and diagram canvases stay dark in both themes (`.diagram-canvas`).
