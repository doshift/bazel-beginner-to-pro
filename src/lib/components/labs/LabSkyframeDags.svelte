<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  type Mode = 'layers' | 'sim';
  type Layer = 'target' | 'configured' | 'action';
  type Scenario = 'clean' | 'logic_edit' | 'comment_edit' | 'sibling_build';
  type NodeState = 'cached' | 'changed' | 'rerun' | 'pruned';

  let mode = $state<Mode>('sim');
  let layer = $state<Layer>('configured');
  let scenario = $state<Scenario>('comment_edit');

  const scenarioMeta: Record<Scenario, { title: string; summary: string; states: Record<string, NodeState> }> = {
    clean: {
      title: 'Warm Cached Build (Zero Edits)',
      summary: 'All SkyValue digests match disk. Zero actions execute — 0.2s turnaround.',
      states: { math_cc: 'cached', ctrl_cc: 'cached', build_pkg: 'cached', act_math: 'cached', act_ctrl: 'cached', act_link: 'cached', act_test: 'cached' }
    },
    logic_edit: {
      title: 'Edit Logic in math.cc',
      summary: 'math.cc digest changes -> CppCompile(math) produces a NEW math.o hash -> CppLink and Test MUST re-run. control.cc stays 100% cached!',
      states: { math_cc: 'changed', ctrl_cc: 'cached', build_pkg: 'cached', act_math: 'rerun', act_ctrl: 'cached', act_link: 'rerun', act_test: 'rerun' }
    },
    comment_edit: {
      title: 'Add Comment Only in math.cc (Early-Cutoff Pruning!)',
      summary: 'CppCompile(math) re-runs, but deterministic compilation produces an IDENTICAL math.o SHA-256. Skyframe triggers EARLY CUTOFF and skips CppLink & Test!',
      states: { math_cc: 'changed', ctrl_cc: 'cached', build_pkg: 'cached', act_math: 'rerun', act_ctrl: 'cached', act_link: 'pruned', act_test: 'pruned' }
    },
    sibling_build: {
      title: 'Edit Flag on Sibling Target //lib:control in BUILD',
      summary: 'PackageValue(//lib) dirties both targets, but //lib:math attributes are unchanged -> Skyframe prunes //lib:math and re-runs only control -> link -> test.',
      states: { math_cc: 'cached', ctrl_cc: 'cached', build_pkg: 'changed', act_math: 'pruned', act_ctrl: 'rerun', act_link: 'rerun', act_test: 'rerun' }
    }
  };

  function fillFor(st: NodeState): string {
    if (st === 'changed') return 'rgba(248, 81, 73, 0.18)';
    if (st === 'rerun') return 'rgba(227, 179, 65, 0.18)';
    if (st === 'pruned') return 'rgba(63, 185, 80, 0.20)';
    return '#1d222b';
  }

  function strokeFor(st: NodeState): string {
    if (st === 'changed') return '#f85149';
    if (st === 'rerun') return '#e3b341';
    if (st === 'pruned') return '#3fb950';
    return '#454e5f';
  }

  function labelFor(st: NodeState): string {
    if (st === 'changed') return 'DIRTY SOURCE';
    if (st === 'rerun') return 'RE-EXECUTED';
    if (st === 'pruned') return 'PRUNED (SKIPPED)';
    return 'CACHED HIT';
  }

  const activeSim = $derived(scenarioMeta[scenario]);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex gap-1.5 flex-wrap">
      <Button type="button" onclick={() => (mode = 'sim')} size="sm" variant={mode === 'sim' ? 'default' : 'outline'}>
        Skyframe Early-Cutoff Simulator
      </Button>
      <Button type="button" onclick={() => (mode = 'layers')} size="sm" variant={mode === 'layers' ? 'default' : 'outline'}>
        Compare The 3 DAG Layers
      </Button>
    </div>

    {#if mode === 'sim'}
      <div class="flex gap-[5px] flex-wrap">
        <Button type="button" onclick={() => (scenario = 'clean')} size="xs" variant={scenario === 'clean' ? 'default' : 'outline'}>No Edit</Button>
        <Button type="button" onclick={() => (scenario = 'logic_edit')} size="xs" variant={scenario === 'logic_edit' ? 'default' : 'outline'}>Edit math.cc Logic</Button>
        <Button type="button" onclick={() => (scenario = 'comment_edit')} size="xs" variant={scenario === 'comment_edit' ? 'default' : 'outline'}>Comment Only (Early Cutoff)</Button>
        <Button type="button" onclick={() => (scenario = 'sibling_build')} size="xs" variant={scenario === 'sibling_build' ? 'default' : 'outline'}>Edit Sibling BUILD</Button>
      </div>
    {:else}
      <div class="flex gap-[5px]">
        <Button type="button" onclick={() => (layer = 'target')} size="xs" variant={layer === 'target' ? 'default' : 'outline'}>1. Target (query)</Button>
        <Button type="button" onclick={() => (layer = 'configured')} size="xs" variant={layer === 'configured' ? 'default' : 'outline'}>2. Configured (cquery)</Button>
        <Button type="button" onclick={() => (layer = 'action')} size="xs" variant={layer === 'action' ? 'default' : 'outline'}>3. Action (aquery)</Button>
      </div>
    {/if}
  </div>

  {#if mode === 'sim'}
    {@const st = activeSim.states}
    <svg viewBox="0 0 860 300" class="block h-auto w-full select-none" role="img" aria-label="Skyframe Early-Cutoff Simulator">
      <defs>
        <marker id="sarr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
        </marker>
      </defs>

      <!-- Edges -->
      <line x1="175" y1="62" x2="275" y2="75" stroke={strokeFor(st.math_cc)} stroke-width="2" marker-end="url(#sarr)" />
      <line x1="175" y1="152" x2="275" y2="95" stroke={strokeFor(st.build_pkg)} stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#sarr)" />
      <line x1="175" y1="168" x2="275" y2="215" stroke={strokeFor(st.build_pkg)} stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#sarr)" />
      <line x1="175" y1="242" x2="275" y2="232" stroke={strokeFor(st.ctrl_cc)} stroke-width="2" marker-end="url(#sarr)" />

      <line x1="455" y1="85" x2="525" y2="145" stroke={st.act_link === 'pruned' ? '#3fb950' : strokeFor(st.act_math)} stroke-width="2.2" stroke-dasharray={st.act_link === 'pruned' ? '5 4' : 'none'} marker-end="url(#sarr)" />
      <line x1="455" y1="225" x2="525" y2="170" stroke={strokeFor(st.act_ctrl)} stroke-width="2" marker-end="url(#sarr)" />
      <line x1="680" y1="158" x2="720" y2="158" stroke={strokeFor(st.act_test)} stroke-width="2.2" stroke-dasharray={st.act_test === 'pruned' ? '5 4' : 'none'} marker-end="url(#sarr)" />

      {#if st.act_link === 'pruned'}
        <rect x="445" y="102" width="96" height="22" rx="4" fill="#14331d" stroke="#3fb950" />
        <text x="493" y="117" fill="#3fb950" font-size="10" font-family="monospace" text-anchor="middle">SHA SAME: STOP!</text>
      {/if}

      <!-- Source Column -->
      <rect x="20" y="30" width="155" height="62" rx="6" fill={fillFor(st.math_cc)} stroke={strokeFor(st.math_cc)} stroke-width="2" />
      <text x="97" y="55" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">math.cc</text>
      <text x="97" y="75" fill={strokeFor(st.math_cc)} font-size="9.5" font-family="monospace" text-anchor="middle">{labelFor(st.math_cc)}</text>

      <rect x="20" y="120" width="155" height="62" rx="6" fill={fillFor(st.build_pkg)} stroke={strokeFor(st.build_pkg)} stroke-width="2" />
      <text x="97" y="145" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">//lib/BUILD</text>
      <text x="97" y="165" fill={strokeFor(st.build_pkg)} font-size="9.5" font-family="monospace" text-anchor="middle">{labelFor(st.build_pkg)}</text>

      <rect x="20" y="210" width="155" height="62" rx="6" fill={fillFor(st.ctrl_cc)} stroke={strokeFor(st.ctrl_cc)} stroke-width="2" />
      <text x="97" y="235" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">control.cc</text>
      <text x="97" y="255" fill={strokeFor(st.ctrl_cc)} font-size="9.5" font-family="monospace" text-anchor="middle">{labelFor(st.ctrl_cc)}</text>

      <!-- Compile Column -->
      <rect x="275" y="45" width="180" height="76" rx="6" fill={fillFor(st.act_math)} stroke={strokeFor(st.act_math)} stroke-width="2" />
      <text x="365" y="74" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">CppCompile(math)</text>
      <text x="365" y="92" fill="#94a3b8" font-size="10" text-anchor="middle">emits math.o</text>
      <text x="365" y="110" fill={strokeFor(st.act_math)} font-size="9.5" font-family="monospace" text-anchor="middle">{labelFor(st.act_math)}</text>

      <rect x="275" y="188" width="180" height="76" rx="6" fill={fillFor(st.act_ctrl)} stroke={strokeFor(st.act_ctrl)} stroke-width="2" />
      <text x="365" y="217" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">CppCompile(control)</text>
      <text x="365" y="235" fill="#94a3b8" font-size="10" text-anchor="middle">emits control.o</text>
      <text x="365" y="253" fill={strokeFor(st.act_ctrl)} font-size="9.5" font-family="monospace" text-anchor="middle">{labelFor(st.act_ctrl)}</text>

      <!-- Link & Test -->
      <rect x="525" y="118" width="155" height="80" rx="6" fill={fillFor(st.act_link)} stroke={strokeFor(st.act_link)} stroke-width="2" />
      <text x="602" y="148" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">CppLink</text>
      <text x="602" y="166" fill="#94a3b8" font-size="10" text-anchor="middle">ecu_fw.elf</text>
      <text x="602" y="185" fill={strokeFor(st.act_link)} font-size="9.5" font-family="monospace" text-anchor="middle">{labelFor(st.act_link)}</text>

      <rect x="720" y="118" width="122" height="80" rx="6" fill={fillFor(st.act_test)} stroke={strokeFor(st.act_test)} stroke-width="2" />
      <text x="781" y="148" fill="#e8ecf3" font-size="12" font-weight="600" text-anchor="middle">ecu_test</text>
      <text x="781" y="166" fill="#94a3b8" font-size="10" text-anchor="middle">SIL suite</text>
      <text x="781" y="185" fill={strokeFor(st.act_test)} font-size="9.5" font-family="monospace" text-anchor="middle">{labelFor(st.act_test)}</text>
    </svg>

    <div class="mt-3 rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-3">
      <div class="font-semibold mb-1">{activeSim.title}</div>
      <div class="text-muted-foreground text-[13px]">{activeSim.summary}</div>
    </div>
  {:else}
    <svg viewBox="0 0 860 255" class="block h-auto w-full select-none" role="img" aria-label="Three Bazel DAG Layers">
      {#if layer === 'target'}
        <text x="20" y="26" fill="#4c9aff" font-size="12" font-family="monospace">LAYER 1: TARGET GRAPH (bazel query) — Unconfigured; ALL select() branches visible</text>
        <rect x="30" y="95" width="160" height="62" rx="6" fill="#21262f" stroke="#4c9aff" stroke-width="2" />
        <text x="110" y="130" fill="#fff" font-size="12.5" font-weight="600" text-anchor="middle">//app:ecu_fw</text>

        <rect x="285" y="45" width="170" height="54" rx="6" fill="#21262f" stroke="#454e5f" stroke-width="2" />
        <text x="370" y="76" fill="#e8ecf3" font-size="12" text-anchor="middle">//gen:arxml_tool</text>

        <rect x="285" y="145" width="170" height="54" rx="6" fill="#21262f" stroke="#454e5f" stroke-width="2" />
        <text x="370" y="176" fill="#e8ecf3" font-size="12" text-anchor="middle">//lib:hal (select())</text>

        <rect x="570" y="55" width="220" height="50" rx="6" fill="#21262f" stroke="#64748b" stroke-dasharray="4 3" />
        <text x="680" y="84" fill="#94a3b8" font-size="11.5" text-anchor="middle">//lib:hal_arm64 (branch A)</text>

        <rect x="570" y="145" width="220" height="50" rx="6" fill="#21262f" stroke="#64748b" stroke-dasharray="4 3" />
        <text x="680" y="174" fill="#94a3b8" font-size="11.5" text-anchor="middle">//lib:hal_x86_sim (branch B)</text>

        <line x1="190" y1="115" x2="285" y2="75" stroke="#64748b" stroke-width="2" />
        <line x1="190" y1="138" x2="285" y2="170" stroke="#64748b" stroke-width="2" />
        <line x1="455" y1="162" x2="570" y2="82" stroke="#64748b" stroke-width="1.6" stroke-dasharray="4 3" />
        <line x1="455" y1="172" x2="570" y2="172" stroke="#64748b" stroke-width="1.6" stroke-dasharray="4 3" />
      {:else if layer === 'configured'}
        <text x="20" y="26" fill="#e3b341" font-size="12" font-family="monospace">LAYER 2: CONFIGURED TARGET GRAPH (bazel cquery) — Platforms, Transitions & select() resolved!</text>
        <rect x="25" y="95" width="180" height="64" rx="6" fill="rgba(76,154,255,0.14)" stroke="#4c9aff" stroke-width="2" />
        <text x="115" y="122" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">//app:ecu_fw</text>
        <text x="115" y="142" fill="#4c9aff" font-size="10" font-family="monospace" text-anchor="middle">[target: arm64-opt]</text>

        <rect x="295" y="42" width="215" height="62" rx="6" fill="rgba(179,146,240,0.14)" stroke="#b392f0" stroke-width="2" />
        <text x="402" y="68" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">//gen:arxml_tool</text>
        <text x="402" y="88" fill="#b392f0" font-size="10" font-family="monospace" text-anchor="middle">[exec: linux-x86_64]</text>

        <rect x="295" y="148" width="215" height="62" rx="6" fill="rgba(63,185,80,0.14)" stroke="#3fb950" stroke-width="2" />
        <text x="402" y="174" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">//lib:hal_arm64</text>
        <text x="402" y="194" fill="#3fb950" font-size="10" font-family="monospace" text-anchor="middle">x86 branch dropped by select()</text>

        <rect x="590" y="42" width="225" height="62" rx="6" fill="rgba(179,146,240,0.12)" stroke="#b392f0" stroke-width="1.8" />
        <text x="702" y="68" fill="#e8ecf3" font-size="11.5" text-anchor="middle">//lib:math [exec: x86_64]</text>
        <text x="702" y="88" fill="#94a3b8" font-size="9.5" text-anchor="middle">Same target, 2 configs!</text>

        <rect x="590" y="148" width="225" height="62" rx="6" fill="rgba(76,154,255,0.12)" stroke="#4c9aff" stroke-width="1.8" />
        <text x="702" y="174" fill="#e8ecf3" font-size="11.5" text-anchor="middle">//lib:math [target: arm64]</text>
        <text x="702" y="194" fill="#94a3b8" font-size="9.5" text-anchor="middle">Zero collision in Skyframe</text>

        <line x1="205" y1="114" x2="295" y2="75" stroke="#b392f0" stroke-width="2" />
        <text x="248" y="82" fill="#b392f0" font-size="9.5" font-family="monospace" text-anchor="middle">cfg=exec</text>
        <line x1="205" y1="140" x2="295" y2="178" stroke="#3fb950" stroke-width="2" />
        <line x1="510" y1="73" x2="590" y2="73" stroke="#b392f0" stroke-width="1.8" />
        <line x1="510" y1="179" x2="590" y2="179" stroke="#4c9aff" stroke-width="1.8" />
      {:else}
        <text x="20" y="26" fill="#3fb950" font-size="12" font-family="monospace">LAYER 3: BIPARTITE ACTION-ARTIFACT GRAPH (bazel aquery) — Exact commands & SHA-256 blobs</text>
        <rect x="20" y="95" width="120" height="58" rx="28" fill="#1d222b" stroke="#94a3b8" stroke-width="1.8" />
        <text x="80" y="128" fill="#e8ecf3" font-size="11.5" text-anchor="middle">math.cc</text>

        <rect x="180" y="95" width="150" height="58" rx="6" fill="rgba(227,179,65,0.16)" stroke="#e3b341" stroke-width="2" />
        <text x="255" y="120" fill="#e3b341" font-size="11.5" font-weight="600" text-anchor="middle">CppCompile</text>
        <text x="255" y="138" fill="#cbd5e1" font-size="9.5" text-anchor="middle">arm-gcc -O2 ...</text>

        <rect x="370" y="95" width="120" height="58" rx="28" fill="#1d222b" stroke="#3fb950" stroke-width="1.8" />
        <text x="430" y="128" fill="#3fb950" font-size="11.5" text-anchor="middle">math.o</text>

        <rect x="530" y="95" width="140" height="58" rx="6" fill="rgba(227,179,65,0.16)" stroke="#e3b341" stroke-width="2" />
        <text x="600" y="120" fill="#e3b341" font-size="11.5" font-weight="600" text-anchor="middle">CppLink</text>
        <text x="600" y="138" fill="#cbd5e1" font-size="9.5" text-anchor="middle">arm-ld ...</text>

        <rect x="710" y="95" width="130" height="58" rx="28" fill="rgba(63,185,80,0.14)" stroke="#3fb950" stroke-width="2" />
        <text x="775" y="128" fill="#3fb950" font-size="11.5" font-weight="600" text-anchor="middle">ecu_fw.elf</text>

        <line x1="140" y1="124" x2="180" y2="124" stroke="#94a3b8" stroke-width="2" />
        <line x1="330" y1="124" x2="370" y2="124" stroke="#e3b341" stroke-width="2" />
        <line x1="490" y1="124" x2="530" y2="124" stroke="#3fb950" stroke-width="2" />
        <line x1="670" y1="124" x2="710" y2="124" stroke="#3fb950" stroke-width="2" />
        <text x="430" y="205" fill="#94a3b8" font-size="11" text-anchor="middle">Pills = Artifacts (Files/Digests) · Rectangles = Actions (Cacheable Commands)</text>
      {/if}
    </svg>
  {/if}
</div>
