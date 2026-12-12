# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A static, client-only Svelte 5 + TypeScript single-page app that teaches Bazel as a "48-hour sprint" (visual labs, anti-pattern diffs, whiteboard drills), plus a small standalone C++ Bazel/Make project in `hands-on-lab/` that the lessons point learners at. There is no backend, router, or SvelteKit.

## Commands

```bash
npm install
npm run dev       # Vite dev server
npm run check     # svelte-check type check
npm run build     # production build to dist/
npm run preview   # serve the built dist/
```

There is no test runner or linter for the web app. `npm run check` and `npm run build` are the verification steps; `check` currently reports 0 errors and many a11y warnings (mostly clickable SVG `<g>` elements).

Hands-on lab (run from `hands-on-lab/`; `LAB_GUIDE.md` says `bazelisk`, plain `bazel` also works):

```bash
bazel test //...
bazel test //app:ecu_test     # single test
bazel run //app:ecu_sim
make && ./build/ecu_sim       # legacy Make build of the same binary, kept for parity lessons
make clean
```

## Architecture

**State and navigation.** `src/App.svelte` owns all cross-view state: the current view, active lab, selected pattern, and completed sprint steps. Views receive it as props and change it through `on*` callbacks, which is how a sprint step deep-links into a lab or pattern. There is no store or context. Only sprint progress is persisted (`localStorage` key `bazel-48h-sprint-v2`; it stores step IDs, so renaming an ID drops that user's progress). Views are swapped with `{#if}`, so component-local state resets on every tab or lab switch.

**Content is mostly data, but not all of it.** Sprint steps, patterns, drills and triage cards live in `src/data/*.ts`, typed by `src/types/bazel.ts`. Lab content is written directly in `src/components/labs/*.svelte`. The `.bazelrc` builder generates its output in `ToolsView.svelte` and is unrelated to `hands-on-lab/.bazelrc`.

**Cross-references the type checker does not cover:**

- `SprintStep.patternIds` are plain strings. A wrong ID silently shows the first pattern. The button label is derived from the ID text before `-vs-`.
- `SprintView.svelte` hardcodes the step ID `d2-b4-whiteboard-drills` to show the drill launch button.
- A new `VisualDiagramKind` needs an SVG branch in `PatternVisualDiff.svelte`; without one it falls into the final `{:else}` and shows the wrong diagram.
- A new lab needs the `VisualLabId` union, the `labs` list and `{#if}` chain in `VisualLabsView.svelte`, and, if a drill uses it, the separate chain in `WhiteboardView.svelte`. That second chain handles only five labs; any other `labId` falls through to the AI migration lab.
- Counts such as "Visual Labs (8)", "Whiteboard Drills (5)" and "Drill n/5" are hardcoded.
- `handsOnCmds` in `data/sprint.ts` and `LAB_GUIDE.md` name real targets in `hands-on-lab/`.

Labs take no props because `WhiteboardView` embeds them as drill answer "blueprints" too.

**Hash math lab.** `src/utils/sha256.ts` is a hand-written synchronous SHA-256, used so `LabHashMathMerkle.svelte` can recompute a Merkle tree inside `$derived`. The digests are real; the REAPI serialization and compiler output around them are simplified simulations. `docs/CACHING_HASH_MATH.md` explains the same pipeline.

**Styling.** All styles are global in `src/styles.css` (CSS variables plus shared classes such as `box`, `badge`, `btn`, `two-col`); no component has a `<style>` block. Diagrams are hand-authored inline SVG, often with literal hex colors matching the theme variables.
