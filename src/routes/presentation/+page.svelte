<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import BazelrcBuilder from '#lib/components/BazelrcBuilder.svelte';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import LabRenderer from '#lib/components/LabRenderer.svelte';
  import WorkedLesson from '#lib/components/lesson/WorkedLesson.svelte';
  import TriageCards from '#lib/components/TriageCards.svelte';
  import VideoPlayer from '#lib/components/VideoPlayer.svelte';
  import ActBannerSlide from '#lib/components/presentation/ActBannerSlide.svelte';
  import ActCheckpointSlide from '#lib/components/presentation/ActCheckpointSlide.svelte';
  import AvEcuPrimitivesSlide from '#lib/components/presentation/AvEcuPrimitivesSlide.svelte';
  import CloudRbeSlide from '#lib/components/presentation/CloudRbeSlide.svelte';
  import CloudRemoteCacheSlide from '#lib/components/presentation/CloudRemoteCacheSlide.svelte';
  import PatternDeckSlide from '#lib/components/presentation/PatternDeckSlide.svelte';
  import SlideShell from '#lib/components/presentation/SlideShell.svelte';
  import WhiteboardDeckSlide from '#lib/components/presentation/WhiteboardDeckSlide.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { getPattern } from '#lib/data/lookup';
  import { SKIP_LIST } from '#lib/data/sprint';
  import { topicsForLevel } from '#lib/navigation';
  import { appHref } from '#lib/paths';
  import type { PatternEntry } from '#lib/types/bazel';

  const TOTAL_SLIDES = 41;

  let deckEl = $state<HTMLElement | null>(null);
  let activeIndex = $state(0);

  function pickPatterns(ids: string[]): PatternEntry[] {
    return ids.flatMap((id) => getPattern(id) ?? []);
  }

  const act1Topics = topicsForLevel(1);
  const act2Topics = topicsForLevel(2);
  const act3Topics = topicsForLevel(3);
  const act4Topics = topicsForLevel(4);

  const act1Patterns = pickPatterns([
    'granular-packages-vs-monolithic-build',
    'split-include-vs-colocated-packages',
    'strict-visibility-vs-public-everywhere'
  ]);
  const act2Patterns = pickPatterns([
    'typed-rules-vs-genrule-bash-spaghetti',
    'depset-vs-list-concat'
  ]);
  const act3Patterns = pickPatterns([
    'hermetic-toolchains-vs-host-path',
    'readonly-dev-remote-cache-vs-shared-write',
    'ccache-inside-bazel-vs-native-cache',
    'reproducible-stamping-vs-volatile-macros',
    'platforms-transitions-vs-flag-soup',
    'sandbox-license-servers-vs-disabling-sandbox'
  ]);
  const act4Patterns = pickPatterns([
    'sil-in-bazel-hil-decoupled',
    'hard-retirement-vs-eternal-dual-build',
    'ai-deterministic-gates-vs-blind-llm-prs'
  ]);

  const ACT_LABELS: [number, string][] = [
    [0, 'Cover'],
    [1, 'Act 1 · Start'],
    [9, 'Act 2 · IVI ECU & 1-Image Primitives'],
    [19, 'Act 3 · Cache, Cloud & Silicon'],
    [33, 'Act 4 · Yocto Coexistence & Fleet']
  ];

  const currentActLabel = $derived.by(() => {
    let label = 'Cover';
    for (const [start, text] of ACT_LABELS) {
      if (activeIndex >= start) label = text;
    }
    return label;
  });

  const progressPct = $derived(
    TOTAL_SLIDES > 1 ? Math.round((activeIndex / (TOTAL_SLIDES - 1)) * 100) : 100
  );

  const HERO_ACTS = [
    {
      act: 'Act 1',
      emoji: '🧱',
      color: 'border-[#4c9aff]/45 bg-[#4c9aff]/8',
      tag: 'text-[#79c0ff]',
      title: 'Set up & name every IVI part',
      plain: 'Pin Bazelisk, isolate HMI apps from sensor daemons with visibility gates, and read the 1-image recipe.'
    },
    {
      act: 'Act 2',
      emoji: '🚘',
      color: 'border-[#3fb950]/45 bg-[#3fb950]/8',
      tag: 'text-[#7ee787]',
      title: 'Popup alert -> tap -> 1 IVI image',
      plain: 'Build cluster_ui, popup_overlay, alert_daemon & action_daemon, verify the 26 PSI loop, and pack 1 .tar image.'
    },
    {
      act: 'Act 3',
      emoji: '⚡',
      color: 'border-[#e3b341]/45 bg-[#e3b341]/8',
      tag: 'text-[#f2cc60]',
      title: 'Cloud cache, RBE & ARM64 HAL',
      plain: 'Speed up CI on GCP/AWS with BwoB, swap virtual sensors for ARM64 SoC stubs, and emit SBOMs with Aspects.'
    },
    {
      act: 'Act 4',
      emoji: '🏭',
      color: 'border-[#b392f0]/45 bg-[#b392f0]/8',
      tag: 'text-[#d2a8ff]',
      title: 'Yocto Base OS + Fleet Rollout',
      plain: 'Keep Yocto/Buildroot for the Linux BSP while Bazel ships fast HMI & daemon partitions org-wide.'
    }
  ];

  const IVI_CHEATSHEET = `cd ivi-ecu-project

# 1. Run all HMI + Daemon unit tests & Closed-Loop IVI SIL (26 PSI -> Popup -> Tap 21C)
bazel test //...

# 2. Run live Closed-Loop IVI Simulation on host laptop
bazel run //ivi/image:ivi_demo

# 3. Swap Sensor HAL to ARM64 SoC stub cleanly via select() + platform()
bazel run //ivi/image:ivi_demo --config=embedded

# 4. Pack 2 HMI binaries + 2 Daemon binaries + 4 systemd units + configs into 1 IVI image!
bazel build //ivi/image:ivi_system_bundle
bazel run //ivi/image:flash_ivi_target

# 5. Toggle alert deduplication cleanly via Starlark bool_flag
bazel test //... --config=no_popup_filter

# 6. Generate SBOM inventory across every HMI & daemon without editing BUILD.bazel
bazel build //ivi/image:ivi_demo \\
  --aspects=//bzl:sbom_aspect.bzl%ivi_sbom_aspect \\
  --output_groups=sbom`;

  function scrollToSlide(targetIdx: number): void {
    if (!deckEl) return;
    const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, targetIdx));
    const el = deckEl.querySelector<HTMLElement>(`section[data-slide-index="${clamped}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  afterNavigate(async ({ to }) => {
    const fragment = to?.url.hash.slice(1);
    const slide = fragment && document.getElementById(fragment);
    if (!slide || !deckEl?.contains(slide) || slide.dataset.slideIndex === undefined) return;
    // Mount the destination and its neighbours before measuring their scroll positions.
    activeIndex = Number(slide.dataset.slideIndex);
    await tick();
    slide.scrollIntoView({ behavior: 'instant', block: 'start' });
  });

  onMount(() => {
    const deck = deckEl;
    if (!deck) return;

    let rafPending = false;
    const updateActive = () => {
      rafPending = false;
      const slides = deck.querySelectorAll<HTMLElement>('section[data-slide-index]');
      const threshold = deck.clientHeight * 0.45;
      let current = 0;
      for (const s of slides) {
        if (s.getBoundingClientRect().top <= threshold) {
          current = Number(s.dataset.slideIndex ?? current);
        } else {
          break;
        }
      }
      activeIndex = current;
    };

    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(updateActive);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, [contenteditable="true"], [role="slider"], [role="radiogroup"], [role="listbox"]'
        )
      ) {
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToSlide(activeIndex - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        scrollToSlide(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        scrollToSlide(TOTAL_SLIDES - 1);
      }
    };

    deck.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    updateActive();

    return () => {
      deck.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKeyDown);
    };
  });
</script>

<svelte:head>
  <title>Presentation · Bazel Mastery</title>
</svelte:head>

<!-- Top hairline progress bar (non-interactive, zero menus) -->
<div class="pointer-events-none fixed inset-x-0 top-0 z-40 h-[3px] bg-border/30" aria-hidden="true">
  <div class="h-full bg-primary transition-[width] duration-200" style:width="{progressPct}%"></div>
</div>

<!-- Subtle bottom-right slide indicator -->
<a href={appHref('/chapters')} class="fixed bottom-3 left-3 z-40 rounded-full border bg-background px-3 py-1 text-xs font-medium underline underline-offset-2">Contents</a>
<div
  class="pointer-events-none fixed right-4 bottom-3 z-40 rounded-full border border-border/50 bg-background/80 px-3 py-1 font-mono text-[11px] text-muted-foreground tabular-nums backdrop-blur-sm"
  aria-live="polite"
>
  {String(activeIndex + 1).padStart(2, '0')} / {TOTAL_SLIDES} · {currentActLabel} · ↑↓ / Scroll
</div>

<main
  bind:this={deckEl}
  class="presentation-deck h-dvh w-screen overflow-x-hidden overflow-y-auto bg-background text-foreground"
  aria-label="Bazel Mastery Visual Presentation"
>
  <!-- ── SLIDE 0: HERO COVER ───────────────────────────────────────────── -->
  <SlideShell index={0} {activeIndex}>
    <div class="relative overflow-hidden rounded-2xl border border-border/60 bg-card/50 p-7 md:p-12">
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -top-28 -left-24 size-96 rounded-full bg-[#4c9aff]/15 blur-3xl"
      ></div>
      <div
        aria-hidden="true"
        class="pointer-events-none absolute -right-24 -bottom-28 size-96 rounded-full bg-[#3fb950]/12 blur-3xl"
      ></div>

      <div class="relative space-y-7">
        <div class="flex flex-wrap items-center gap-2">
          <Badge variant="outline" class="font-mono text-xs">/install</Badge>
          <Badge variant="outline" class="font-mono text-xs">/reference/be</Badge>
          <Badge variant="outline" class="font-mono text-xs">IVI ECU (Bazel 9)</Badge>
          <Badge variant="outline" class="font-mono text-xs">HMI + Daemons → 1 Image</Badge>
          <Badge variant="outline" class="font-mono text-xs">/extending</Badge>
          <Badge variant="outline" class="font-mono text-xs">/release</Badge>
          <Badge class="font-mono text-xs">Read a diagram · Write the syntax · Check it locally</Badge>
        </div>

        <div class="space-y-3">
          <h1 class="max-w-5xl text-3xl font-black tracking-tight md:text-6xl">
            Bazel Mastery: From Empty Folder to Single-Image IVI ECU Fleet
          </h1>
          <p class="max-w-3xl text-base text-muted-foreground md:text-xl">
            A tire sensor drops to <strong class="text-foreground">26 PSI.</strong>
            Your <GlossaryText text="IVI" /> ECU needs a background daemon to pop up a warning on the <GlossaryText text="HMI" />, another daemon to act on the driver’s tap, and <strong class="text-foreground">1 deterministic image</strong> holding every binary and <GlossaryText text="systemd" /> service—faster and cleaner than rebuilding Yocto or Buildroot recipes every edit.
          </p>
        </div>

        <div class="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {#each HERO_ACTS as item (item.act)}
            <div class="rounded-xl border p-4 {item.color}">
              <div class="mb-2 flex items-center justify-between">
                <span class="font-mono text-xs font-bold uppercase tracking-wider {item.tag}">{item.act}</span>
                <span class="text-lg" aria-hidden="true">{item.emoji}</span>
              </div>
              <h2 class="mb-1 text-sm font-bold">{item.title}</h2>
              <p class="text-xs leading-relaxed text-muted-foreground"><GlossaryText text={item.plain} /></p>
            </div>
          {/each}
        </div>

        <div class="flex flex-wrap items-center justify-between gap-4 border-t border-border/40 pt-4">
          <span class="font-mono text-xs text-muted-foreground">
            Follow our IVI cockpit from a laptop SIL check to Yocto BSP coexistence · Hover any underlined term like <GlossaryText text="hermetic" />, <GlossaryText text="rootfs" />, or <GlossaryText text="BwoB" /> for an instant 4-year-old explanation.
          </span>
          <Button href={appHref(`/learn/${act1Topics[0].id}`)} variant="outline">Read chapter by chapter</Button>
          <Button type="button" size="lg" onclick={() => scrollToSlide(1)}>
            Begin Act 1 ↓
          </Button>
        </div>
      </div>
    </div>
  </SlideShell>

  <!-- ── ACT 1 · START & SPEAK BAZEL (Slides 1–8) ──────────────────────── -->
  <ActBannerSlide
    index={1}
    {activeIndex}
    actNumber={1}
    title="Set up the workshop and separate HMI UIs from daemons"
    docTrack="Begin · bazel.build/install + /reference/be"
    storyBeat="Day 0 · From an empty laptop to isolated IVI components"
    plainEnglish="Pin the exact Bazel release with Bazelisk, inspect builds before running compilers, isolate HMI screens from hardware HAL, and see how multiple component layers feed one IVI image target."
    accent="blue"
    milestones={[
      { label: 'Bazelisk', detail: 'Every dev laptop & CI node pins the exact same Bazel release via .bazelversion.' },
      { label: 'Commands', detail: 'Inspect targets with query, driver swaps with cquery, and packagers with aquery.' },
      { label: 'Firewalls & Layout', detail: 'Colocated HMI & daemon packages with package_group visibility around sensor HAL.' },
      { label: '1-Image Rule Refs', detail: 'Every C/C++ rule, tag, Make var ($(execpath) vs $(rootpath)) & packaging layer.' }
    ]}
  />

  <SlideShell
    index={2}
    {activeIndex}
    actTag="Act 1 · Lab 1"
    badge="bazel.build/install"
    title="Install, Bazelisk, OS Gotchas, Docker CI, Source Bootstrap & IDEs"
    plainEnglish="Bazelisk is a smart vending machine: every IVI laptop and CI machine reads the same .bazelversion sticker before running."
    accent="blue"
    deferMount
  >
    <LabRenderer labId="install-setup" flush />
  </SlideShell>

  <SlideShell
    index={3}
    {activeIndex}
    actTag="Act 1 · Lab 2"
    badge="Internals & Comparison"
    title="Ask what the IVI image needs before packing it (and why Bazel beats Yocto loops)"
    plainEnglish="Use query to list HMI & daemon layers, cquery to check ARM64 driver swaps, and aquery to inspect exact packager actions."
    accent="blue"
    deferMount
  >
    <LabRenderer labId="command-execution-flow" flush />
  </SlideShell>

  <SlideShell
    index={4}
    {activeIndex}
    actTag="Act 1 · Lab 3"
    badge="C4 Architecture"
    title="C4 Blueprint: Inside Bazel’s C++ Client & Stateful JVM Daemon"
    plainEnglish="Unlike Yocto re-parsing BitBake metadata on disk, Bazel’s warm JVM server holds the entire IVI DAG in memory between builds."
    accent="blue"
    deferMount
  >
    <LabRenderer labId="c4-blueprint" flush />
  </SlideShell>

  <SlideShell
    index={5}
    {activeIndex}
    actTag="Act 1 · Lab 4"
    badge="IVI Monorepo Layout"
    title="Give each HMI component, daemon & systemd unit its own tidy package"
    plainEnglish="Colocate BUILD.bazel, C++, tests, and .service files inside ivi/hmi/* and ivi/daemons/* — while Bazel keeps build scraps safely outside Git."
    accent="blue"
    deferMount
  >
    <LabRenderer labId="internals-structure" flush />
  </SlideShell>

  <SlideShell
    index={6}
    {activeIndex}
    actTag="Act 1 · Lab 5"
    badge="bazel.build/reference/be"
    title="Build Encyclopedia: Functions, Make Vars, Tags, C++ & Image Rules"
    plainEnglish="Each HMI or daemon exports an install layer (`*_pkg`), and `//ivi/image:ivi_system_bundle` collects all layers into 1 deterministic tarball."
    accent="blue"
    deferMount
  >
    <LabRenderer labId="build-encyclopedia" flush />
  </SlideShell>

  <SlideShell
    index={7}
    {activeIndex}
    actTag="Act 1 · Anti-Patterns"
    badge="3 Showdowns"
    title="IVI Repo Structure: What Breaks vs. What Scales"
    plainEnglish="Separate HMI packages cleanly from daemons, colocate source & systemd tests, and stop UIs from directly including hardware HAL."
    accent="blue"
    deferMount
  >
    <PatternDeckSlide patterns={act1Patterns} />
  </SlideShell>

  <SlideShell
    index={8}
    {activeIndex}
    actTag="Act 1 · Checkpoint"
    badge="Chapters 1–4"
    title="Act 1 Quick Knowledge Check"
    plainEnglish="Verify your mental model before running the full IVI closed loop & 1-image packager in Act 2."
    accent="blue"
    deferMount
  >
    <ActCheckpointSlide topics={act1Topics} />
  </SlideShell>

  <!-- ── ACT 2 · BUILD & EXTEND GREENFIELD IVI ECU (Slides 9–18) ──── -->
  <ActBannerSlide
    index={9}
    {activeIndex}
    actNumber={2}
    title="Pop up the 26 PSI alert, handle the tap & pack 1 IVI image"
    docTrack="Greenfield · Multi-Component IVI ECU & Starlark Inside-Out"
    storyBeat="Act 2 · From isolated components to one application bundle"
    plainEnglish="Build the screens and daemons against a generated header, check the warning loop in software, and pack the application files. The archive is not a bootable operating system."
    accent="green"
    milestones={[
      { label: 'IVI Closed Loop', detail: '26 PSI -> alert_daemon -> popup_overlay -> driver tap -> action_daemon -> 1 .tar image' },
      { label: 'Skyframe Cutoff', detail: 'Edit a daemon comment — cluster_ui & popup_overlay stay 100% cached.' },
      { label: 'Multi-Repo & Primitives', detail: 'Private BCR per component repo vs monorepo, custom packaging rules, depsets & macros.' },
      { label: '5-Bug Debug Lab', detail: 'Fix O(N²) .to_list() OOM, cfg="exec" codegen, select() HAL & bash genrules.' }
    ]}
  />

  <SlideShell
    index={10}
    {activeIndex}
    actTag="Act 2 · Lab 6"
    badge="Runnable Bazel 9 Project"
    title="Greenfield IVI ECU: HMI UIs + Daemons + 1-Image Packager (7-Step Build)"
    plainEnglish="Click any package in the IVI architecture (alert_daemon, action_daemon, popup_overlay, cluster_ui, ivi_system_bundle) to inspect real verified Bazel 9 code."
    accent="green"
    deferMount
  >
    <LabRenderer labId="gateway-ecu-walkthrough" flush />
  </SlideShell>

  <SlideShell
    index={11}
    {activeIndex}
    actTag="Act 2 · Lab 7"
    badge="Skyframe Engine"
    title="3-Layer Skyframe DAGs & Early-Cutoff Change Pruning"
    plainEnglish="Edit a comment in alert_daemon.cc. When object bytes stay SHA-256 identical, Skyframe prunes downstream relinks while both HMI UIs stay untouched."
    accent="green"
    deferMount
  >
    <LabRenderer labId="skyframe-dags" flush />
  </SlideShell>

  <SlideShell
    index={12}
    {activeIndex}
    actTag="Act 2 · Animation 1"
    badge="Canvas Motion"
    title="Watch Skyframe Early-Cutoff Prune an IVI Daemon Rebuild Live"
    plainEnglish="Press Play to watch alert_daemon.cc dirty propagation meet SHA-256 fingerprint pruning in real time."
    accent="green"
    deferMount
  >
    <VideoPlayer videoId="skyframe-cutoff-video" active={activeIndex === 12} />
  </SlideShell>

  <SlideShell
    index={13}
    anchor="component-blueprint"
    {activeIndex}
    actTag="Act 2 · IVI & Multi-Repo Blueprint"
    badge="Modules · Rules · Depsets · Macros"
    title="IVI ECU Pattern: Multi-Repo vs. Monorepo & Packing 1 Image in Bazel"
    plainEnglish="See how separate teams can publish components as modules and hand one Bazel application archive to the OS team. The local demo builds and inspects the archive; deployment is a separate step."
    accent="green"
    deferMount
  >
    <AvEcuPrimitivesSlide />
  </SlideShell>

  <SlideShell
    index={14}
    {activeIndex}
    actTag="Act 2 · Lab 8"
    badge="11-Tab Deep Reference"
    title="Starlark Inside-Out: Modules, Rules, Symbolic Macros, depset & Code Org"
    plainEnglish="Open the recipe engine behind our IVI project: how ivi_events_codegen(), ivi_component(), and ivi_system_image() actually work in Starlark."
    accent="green"
    deferMount
  >
    <LabRenderer labId="starlark-syntax" flush />
  </SlideShell>

  <SlideShell
    index={15}
    {activeIndex}
    actTag="Act 2 · Animation 2"
    badge="Canvas Motion"
    title="Watch How Modules, Rules, Providers & depsets Wire Targets Together"
    plainEnglish="Visual walkthrough of BUILD evaluation, Symbolic Macros, and lazy Action registration."
    accent="green"
    deferMount
  >
    <VideoPlayer videoId="starlark-syntax-video" active={activeIndex === 15} />
  </SlideShell>

  <SlideShell
    index={16}
    {activeIndex}
    actTag="Act 2 · Lab 9"
    badge="Interactive Fixer"
    title="Team-Scale Starlark Bug-Fix Lab (Spot & Fix All 5 Traps)"
    plainEnglish="30 engineers just joined your HMI & Daemon teams — catch the OOM .to_list(), missing cfg='exec', HAL leak, and bash genrules."
    accent="green"
    deferMount
  >
    <LabRenderer labId="starlark-debug-lab" flush />
  </SlideShell>

  <SlideShell
    index={17}
    {activeIndex}
    actTag="Act 2 · Anti-Patterns"
    badge="2 Showdowns"
    title="Starlark & Codegen: Typed Rules + depsets vs. Bash & O(N²) Lists"
    plainEnglish="Replace flaky bash tar/genrules and RAM-burning list copies with hermetic cfg='exec' packagers and O(1) depsets."
    accent="green"
    deferMount
  >
    <PatternDeckSlide patterns={act2Patterns} />
  </SlideShell>

  <SlideShell
    index={18}
    {activeIndex}
    actTag="Act 2 · Checkpoint"
    badge="Chapters 5–8"
    title="Act 2 Quick Knowledge Check"
    plainEnglish="Lock in the closed-loop IVI build, 1-image packaging, Skyframe pruning, and Starlark mastery before scaling caching & hardware in Act 3."
    accent="green"
    deferMount
  >
    <ActCheckpointSlide topics={act2Topics} />
  </SlideShell>

  <!-- ── ACT 3 · SCALE TO 2-MIN CI & REAL ECU SILICON (Slides 19–32) ──── -->
  <ActBannerSlide
    index={19}
    {activeIndex}
    actNumber={3}
    title="Share 2-minute cloud builds and swap IVI sensor hardware"
    docTrack="Pro · Combined Cache, Cloud RBE, Silicon & bazel.build/extending"
    storyBeat="Act 3 · Faster than Yocto sstate — and ready for ARM64 IVI boards"
    plainEnglish="Cache unchanged HMI UIs & daemons on GCP/AWS with BwoB, swap virtual sensors for ARM64 stubs declaratively, and generate SBOM manifests without touching BUILD.bazel."
    accent="amber"
    milestones={[
      { label: 'Combined Cache + BwoB', detail: 'Workspace -> SSD Disk -> GCS / S3 Remote -> Spot RBE' },
      { label: 'Cloud Cache & RBE', detail: 'Setup GCS/S3 Remote Cache + GKE/EKS Spot RBE Workers' },
      { label: 'ARM64 IVI & FlexLM', detail: 'Declarative platform() + scoped FlexLM RBE pools' },
      { label: 'Extending Bazel Pro', detail: 'AEGs, exec_groups, Finalizers, Coverage & Chained Aspects' }
    ]}
  />

  <SlideShell
    index={20}
    {activeIndex}
    actTag="Act 3 · Lab 10"
    badge="REAPI v2 + BwoB"
    title="4-Tier Combined Cache & Build without the Bytes (BwoB) Simulator"
    plainEnglish="Let HMI developers fetch ONLY popup_overlay or ivi_system_bundle.tar while CI’s cached daemon .o/.a artifacts stay in the cloud."
    accent="amber"
    deferMount
  >
    <LabRenderer labId="cache-bwob" flush />
  </SlideShell>

  <SlideShell
    index={21}
    {activeIndex}
    actTag="Act 3 · Lab 11"
    badge="Live Cryptography"
    title="Live SHA-256 Merkle Tree & Avalanche Hash Math Lab"
    plainEnglish="Type one extra space or leaked PATH character and watch half the Action Digest bits flip instantly."
    accent="amber"
    deferMount
  >
    <LabRenderer labId="hash-math-merkle" flush />
  </SlideShell>

  <SlideShell
    index={22}
    {activeIndex}
    actTag="Act 3 · Animation 3"
    badge="Canvas Motion"
    title="Watch the SHA-256 Merkle Avalanche Effect In Motion"
    plainEnglish="Why sorted Directory Merkle Trees reuse 500MB IVI SDK toolchains while 1 dirty env var breaks cache keys."
    accent="amber"
    deferMount
  >
    <VideoPlayer videoId="merkle-avalanche-video" active={activeIndex === 22} />
  </SlideShell>

  <SlideShell
    index={23}
    {activeIndex}
    actTag="Act 3 · Lab 12"
    badge="Cache Strategy"
    title="Bazel Combined Cache vs. Yocto sstate vs. ccache"
    plainEnglish="Why Yocto owns slow kernel/rootfs recipes while Bazel caches every fast IVI C++ daemon, Python codegen, .tar image & SIL test."
    accent="amber"
    deferMount
  >
    <LabRenderer labId="cache-comparison" flush />
  </SlideShell>

  <SlideShell
    index={24}
    {activeIndex}
    actTag="Act 3 · Animation 4"
    badge="Canvas Motion"
    title="Cache Showdown: Timestamp Rebuild vs. Deterministic Action Cache"
    plainEnglish="Compare Make, Yocto sstate, and Bazel AC/CAS head-to-head."
    accent="amber"
    deferMount
  >
    <VideoPlayer videoId="cache-showdown-video" active={activeIndex === 24} />
  </SlideShell>

  <SlideShell
    index={25}
    {activeIndex}
    actTag="Act 3 · Animation 5"
    badge="Canvas Motion"
    title="When (and When NOT) to Wire ccache in a Bazel Monorepo"
    plainEnglish="See why double-hashing and ~/.ccache sandbox holes hurt regular IVI cc_library targets."
    accent="amber"
    deferMount
  >
    <VideoPlayer videoId="ccache-in-bazel-video" active={activeIndex === 25} />
  </SlideShell>

  <SlideShell
    index={26}
    {activeIndex}
    actTag="Act 3 · Config Generator"
    badge=".bazelrc Guardrails"
    title="Write the IVI team’s shared .bazelrc"
    plainEnglish="Choose who reads cached HMI/daemon artifacts and who may publish them. Back up client flags with IAM/service permissions."
    accent="amber"
    deferMount
  >
    <BazelrcBuilder />
  </SlideShell>

  <SlideShell
    index={27}
    anchor="cloud-cache"
    {activeIndex}
    actTag="Act 3 · Cloud Remote Cache"
    badge="GCP (GCS) & AWS (S3)"
    title="Setup Remote Cache on Google Cloud Platform & AWS"
    plainEnglish="Wire GCS native HTTP or GKE/EKS REAPI proxies backed by S3 so CI packs once and every IVI laptop downloads cached layers in seconds."
    accent="amber"
    deferMount
  >
    <CloudRemoteCacheSlide />
  </SlideShell>

  <SlideShell
    index={28}
    anchor="remote-execution"
    {activeIndex}
    actTag="Act 3 · Cloud RBE"
    badge="GKE Spot & EKS Karpenter"
    title="Setup Remote Build Execution (RBE) on GCP & AWS"
    plainEnglish="Compile Qt/HMI widgets, background daemons & run ivi_e2e_sil_test in parallel across Spot worker pools using open REAPI v2."
    accent="amber"
    deferMount
  >
    <CloudRbeSlide />
  </SlideShell>

  <SlideShell
    index={29}
    {activeIndex}
    actTag="Act 3 · Lab 13"
    badge="Hardware & Licensing"
    title="Target IVI Silicon: Cross-Compilation, Platforms & FlexLM Sandboxes"
    plainEnglish="Swap virtual_sensors.cc cleanly for hw_can_sensor_stub.cc via --config=embedded, and scope proprietary licensed SoC compilers safely."
    accent="amber"
    deferMount
  >
    <LabRenderer labId="embedded-toolchains" flush />
  </SlideShell>

  <SlideShell
    index={30}
    {activeIndex}
    actTag="Act 3 · Lab 14"
    badge="bazel.build/extending/*"
    title="Extending Bazel Pro: AEGs, Exec Groups, Finalizers, Coverage & Chained Aspects"
    plainEnglish="Route GPU shaders vs C++ daemons vs HSM image signing to separate RBE pools, audit packages via Finalizers, and emit SBOMs across the entire IVI image."
    accent="amber"
    deferMount
  >
    <LabRenderer labId="extending-pro" flush />
  </SlideShell>

  <SlideShell
    index={31}
    {activeIndex}
    actTag="Act 3 · Anti-Patterns"
    badge="6 Showdowns"
    title="Caching, Stamping & Hardware: 6 Enterprise Mistakes to Avoid"
    plainEnglish="Compare leaked PATH, WIP cache poisoning, __DATE__ macros breaking image hashes, ccache hacks, flag soup, and global sandbox disables."
    accent="amber"
    deferMount
  >
    <PatternDeckSlide patterns={act3Patterns} />
  </SlideShell>

  <SlideShell
    index={32}
    {activeIndex}
    actTag="Act 3 · Checkpoint"
    badge="Chapters 9–11"
    title="Act 3 Quick Knowledge Check"
    plainEnglish="Explain how BwoB speeds up HMI devs, why hw_can_sensor_stub.cc was selected, and how Aspects audit the packaged IVI stack."
    accent="amber"
    deferMount
  >
    <ActCheckpointSlide topics={act3Topics} />
  </SlideShell>

  <!-- ── ACT 4 · ENTERPRISE FLEET ROLLOUT & YOCTO COEXISTENCE (Slides 33–40) ── -->
  <ActBannerSlide
    index={33}
    {activeIndex}
    actNumber={4}
    title="Pair Yocto Base OS with Bazel 1-Image IVI & Roll Out Safely"
    docTrack="Enterprise · Yocto Coexistence, bazel.build/release & AI Ops"
    storyBeat="Act 4 · From one packaged IVI image to an org-wide platform cutover"
    plainEnglish="Keep Yocto/Buildroot building the slow Linux BSP while Bazel ships all HMI & daemon components in 1 fast partition. Prove parity, gate AI agents with BEP, and defend the cutover."
    accent="purple"
    milestones={[
      { label: 'Yocto + Parity + SIL/HIL', detail: 'Base OS BSP in Yocto + Bazel 1-Image App Partition + Decoupled Display HIL' },
      { label: 'LTS & Rule Matrix', detail: 'Active/Maintenance/EOL, --incompatible_* & bridge releases (/release)' },
      { label: 'BEP + Gated AI', detail: 'AST-grounded agents verified by buildifier + SIL + ivi_system_bundle parity' },
      { label: 'Defense & Triage', detail: '5 production playbooks + 5 timed 5-minute Principal whiteboard drills' }
    ]}
  />

  <SlideShell
    index={34}
    {activeIndex}
    actTag="Act 4 · Lab 15"
    badge="Yocto Coexistence & Migration"
    title="Yocto/Make Parity, ISO 26262 & Decoupled IVI Bench SIL/HIL Split"
    plainEnglish="Compare legacy Make/Yocto daemons with Bazel ELF outputs, seal hil_release_bundle, and keep display bench flashing cleanly outside bazel test."
    accent="purple"
    deferMount
  >
    <LabRenderer labId="make-parity-hil" flush />
  </SlideShell>

  <SlideShell
    index={35}
    {activeIndex}
    actTag="Act 4 · Lab 16"
    badge="bazel.build/release/*"
    title="Releases, LTS vs. Rolling, Backward Flags & Rule Compatibility Matrix"
    plainEnglish="Pin 3-year LTS releases in .bazelversion, test Rolling nightly on ivi_e2e_sil_test, bisect with bazelisk --migrate, and upgrade rulesets one step at a time."
    accent="purple"
    deferMount
  >
    <LabRenderer labId="release-lifecycle" flush />
  </SlideShell>

  <SlideShell
    index={36}
    {activeIndex}
    actTag="Act 4 · Lab 17"
    badge="BEP & AI Oracle"
    title="Enterprise Operations: BEP Telemetry & Deterministically Gated AI Migration"
    plainEnglish="Convert legacy Yocto/CMake IVI recipes using AI agents gated by AST facts, SIL verification, 1-image packaging, and Build Event Protocol receipts."
    accent="purple"
    deferMount
  >
    <LabRenderer labId="ai-gated-migration" flush />
  </SlideShell>

  <SlideShell
    index={37}
    {activeIndex}
    actTag="Act 4 · Anti-Patterns"
    badge="3 Showdowns"
    title="Rollout & AI Governance: What Ships Safely vs. What Stalls Orgs"
    plainEnglish="Decoupled HIL display benches, retiring duplicate Yocto app recipes after cutover, and AST+Oracle gated AI PRs."
    accent="purple"
    deferMount
  >
    <PatternDeckSlide patterns={act4Patterns} />
  </SlideShell>

  <SlideShell
    index={38}
    {activeIndex}
    actTag="Act 4 · On-Call Playbook"
    badge="5 Diagnostics"
    title="Production Triage Playbooks: OOM, Cache Miss, FlexLM, Flakes & ELF Diffs"
    plainEnglish="Exact diagnostic command and root-cause fix for the 5 alerts you will actually see operating enterprise IVI Bazel CI."
    accent="purple"
    deferMount
  >
    <TriageCards />
  </SlideShell>

  <SlideShell
    index={39}
    {activeIndex}
    actTag="Act 4 · Rehearsal"
    badge="5 Timed Drills"
    title="Principal Whiteboard Defense (5-Minute Cold Rehearsal)"
    plainEnglish="Start the timer, sketch each IVI architecture cold from memory (Skyframe, Cloud BwoB, ARM64 HAL, Yocto 1-Image Cutover, AI ROI), then reveal probes."
    accent="purple"
    deferMount
  >
    <WhiteboardDeckSlide />
  </SlideShell>

  <SlideShell
    index={40}
    {activeIndex}
    actTag="Act 4 · Finale"
    badge="Chapters 12–15 + Run Locally"
    title="The cutover meeting: ship the Bazel 1-image IVI pipeline?"
    plainEnglish="ivi_e2e_sil_test passed (26 PSI alert + driver tap verified) and ivi_system_bundle.tar packaged all 4 components. Review the final release gate and run the whole repo locally."
    accent="purple"
    deferMount
  >
    <div class="space-y-6">
      <WorkedLesson lessonId="fleet-decision" />
      <ActCheckpointSlide topics={act4Topics} />

      <div class="grid gap-4 lg:grid-cols-2">
        <div>
          <h3 class="mb-2 text-sm font-semibold">Run the Greenfield IVI ECU Project Locally</h3>
          <CodeBlock filename="shell · ivi-ecu-project/" code={IVI_CHEATSHEET} variant="good" />
        </div>

        <div class="space-y-2">
          <h3 class="text-sm font-semibold">What You Can Safely Skip</h3>
          <ul class="space-y-2">
            {#each SKIP_LIST as item (item.topic)}
              <li class="rounded-lg border border-border/60 bg-card/50 p-3">
                <div class="text-sm font-medium">{item.topic}</div>
                <p class="mt-0.5 text-xs text-muted-foreground"><GlossaryText text={item.reason} /></p>
              </li>
            {/each}
          </ul>
          <div class="pt-2">
            <Button type="button" variant="outline" onclick={() => scrollToSlide(0)}>
              ↑ Back to Slide 1
            </Button>
          </div>
        </div>
      </div>
    </div>
  </SlideShell>
</main>
