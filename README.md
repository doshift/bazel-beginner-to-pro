# Bazel 48-Hour Visual Mastery

A static learning app that teaches Bazel as a guided path. It is built with SvelteKit 3, Tailwind v4 and shadcn-svelte, and every route is prerendered.

Content: 8 topics in 4 levels, 10 interactive labs, 5 animation videos, 14 anti-pattern vs good-pattern diffs, 5 timed whiteboard drills, 5 triage cards, and a C++ Make + Bazel hands-on project in `hands-on-lab/`.

## Quick start

Node 22 is required (`.nvmrc`).

```bash
nvm use
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Prerender every route to `build/` |
| `npm run preview` | Serve the built `build/` |
| `npm run check` | `svelte-kit sync` + `svelte-check` |
| `npm test` | Vitest (`vitest run`) |

## Learning path

| Level | Focus |
|---|---|
| 1 Beginner | Architecture, languages, directory layout, Skyframe DAGs |
| 2 Intermediate | Caching, hash math, Starlark invariants |
| 3 Advanced | Embedded platforms, license sandboxes, Make-to-Bazel parity and HIL |
| 4 Principal | AI-gated migration, BEP observability, whiteboard drills |

Pick a role (architect, lead, developer) to see recommended items first. Press Cmd/Ctrl+K to search topics, labs, patterns, videos and drills. Progress is stored in the browser only.

## Routes

| Route | Content |
|---|---|
| `/` | Home: next step, level progress, role picker |
| `/learn/[topicId]` | One topic (8) with its labs, patterns, video and gate quiz |
| `/labs`, `/labs/[labId]` | The 10 labs |
| `/videos`, `/videos/[videoId]` | The 5 animation videos (60 FPS canvas, narration, `.webm` export) |
| `/patterns`, `/patterns/[patternId]` | The 14 pattern diffs |
| `/drills`, `/drills/[drillId]` | The 5 timed whiteboard drills |
| `/toolkit` | `.bazelrc` builder and triage cards |
| `/hands-on` | Guide to `hands-on-lab/` |

## Diagrams

The 12 C4 and UML-style diagrams (C4 L1-L4, AI gated migration, cache lookup, Make parity, two embedded toolchain views, two Skyframe DAG views, Merkle tree) are data specs in `src/lib/diagrams/`, rendered by Svelte Flow with ELK auto-layout. The Internals-lab pictures and the 14 pattern diffs remain hand-drawn SVG.

## Hands-on lab

`hands-on-lab/` is a standalone C++ project with both Bazel and Make builds. See `hands-on-lab/LAB_GUIDE.md`.

```bash
cd hands-on-lab
bazel test //...
bazel run //app:ecu_sim
```
