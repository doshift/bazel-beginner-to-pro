# Bazel Mastery: build a dashboard warning from scratch

A static learning app that teaches Bazel as a guided path. It is built with SvelteKit 3, Tailwind v4 and shadcn-svelte, and every route is prerendered.

Follow one dashboard warning: a tire reports 26 PSI, a background service raises an alert, and the driver sees and acknowledges it. The application handles the messages. Bazel builds the programs, runs the software test and packages the delivery. The course starts with a text file and ends with a decision about whether the evidence is sufficient for a fleet release.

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

| Module | What the learner does |
|---|---|
| 1 · Name the pieces and read a build | Build a filegroup, inspect a header-generation action, read library dependencies and follow a program into an application archive. |
| 2 · Make the warning work | Test the popup and climate response, trace an edit, and explain how a Starlark rule declares the generator and its inputs. |
| 3 · Build for another team and another device | Separate cache hits from remote execution, select a sensor stub, and collect a scoped dependency inventory. |
| 4 · Decide what is ready to ship | Prepare a bench handoff, compare builder versions, read test and package evidence, and decide whether to promote or hold. |

Opening the site displays Chapter 1. Each chapter starts with a labeled picture, a matching syntax example and one takeaway. Follow **Next** to keep going, or expand **Why it works** or **Full diagram, code & commands** for the deeper explanation. The reader and its disclosures work without JavaScript. Labs, anti-pattern comparisons, videos and drills remain interactive optional references.

## Routes

| Route | Content |
|---|---|
| `/` | Chapter 1, ready to read |
| `/learn/[topicId]` | Read-only chapters with code, diagrams and optional related resources |
| `/chapters` | Table of contents grouped by module |
| `/reference` | Reference library: choose a resource by the question it helps answer |
| `/presentation` | Original visual presentation, including cloud cache and remote execution material |
| `/labs`, `/labs/[labId]` | The 17 interactive labs |
| `/videos`, `/videos/[videoId]` | The 5 animation videos (60 FPS canvas, narration, `.webm` export) |
| `/patterns`, `/patterns/[patternId]` | The 14 pattern diffs |
| `/drills`, `/drills/[drillId]` | The 5 timed whiteboard drills |
| `/toolkit` | `.bazelrc` builder and triage cards |
| `/hands-on` | IVI dashboard capstone and the separate Make/Bazel comparison project |

## Diagrams and lesson authoring

Worked examples in [workedLessons.ts](src/lib/data/workedLessons.ts) use process diagrams for ordered work, dependency trees for “needs,” deployment diagrams for where tools run, and UML sequence diagrams for messages over time. The dashboard integration chapter pairs actual C++ assertions with the runtime sequence and the `cc_test` declaration with a separate build graph. Deeper interactive graphs are defined in [diagrams/](src/lib/diagrams/) and laid out with ELK.

Author the question, concept explanations, prediction, checkpoint and transition in [sprint.ts](src/lib/data/sprint.ts). Keep chapter IDs stable: they are URLs and saved-progress keys. Set `lessonId` to the corresponding worked example. Write the example once, use `?raw` for excerpts from the supplied project, and make the writing task match exactly one fragment of that code. Lab pages, chapters, drill blueprints and slides reuse the renderer. For an anti-pattern, pair the before/after diagrams with their respective snippets and attach the writing task to the good example in [patterns.ts](src/lib/data/patterns.ts). `npm test` checks cross-references and syntax gaps; `npm run build` prerenders the routes.

## Check the dashboard locally

From [ivi-ecu-project/](ivi-ecu-project/), with Bazelisk and a local C++ toolchain:

```bash
bazelisk aquery 'mnemonic("IviEventsCodegen", //idl:ivi_events_hdr)'
bazelisk test //...
bazelisk run //ivi/image:ivi_demo
bazelisk cquery 'labels(srcs, //ivi/hal:sensor_bridge)' --config=embedded
bazelisk build //ivi/image:ivi_system_bundle
bazelisk run //ivi/image:flash_ivi_target
```

The host software test checks the 26 PSI warning and driver response. The embedded configuration selects a host-compatible driver stub. The archive contains two screen programs, two background services, their service units, configuration and a manifest. Despite its name, `flash_ivi_target` **only inspects** that archive. These checks do not produce signed firmware, boot an operating system or test a physical board.

## Hands-on lab

`hands-on-lab/` is a standalone C++ project with both Bazel and Make builds. See `hands-on-lab/LAB_GUIDE.md`.

```bash
cd hands-on-lab
bazel test //...
bazel run //app:ecu_sim
```
