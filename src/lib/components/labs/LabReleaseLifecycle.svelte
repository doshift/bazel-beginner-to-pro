<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { activateOnKey } from '#lib/a11y';

  type RelTab = 'model' | 'compat' | 'rule-matrix' | 'playbook';

  let tab = $state<RelTab>('model');
  let compatStage = $state<number>(2);
  let matrixStep = $state<0 | 1 | 2>(1);
  let matrixMode = $state<'manageable' | 'cliff'>('manageable');

  const COMPAT_STAGES = [
    {
      step: 1,
      title: '1. Breaking Change Lands Behind --incompatible_* = false',
      summary: 'A new Major LTS breaking change ships DISABLED by default so existing builds stay 100% green.',
      cmd: 'bazel test //...  # Nothing breaks yet!'
    },
    {
      step: 2,
      title: '2. Backported to Current LTS + GitHub migration-<N> Recipe',
      summary: 'Bazel backports the flag to the current LTS release and publishes an official migration recipe & buildifier lint.',
      cmd: 'buildifier --lint=fix -r .'
    },
    {
      step: 3,
      title: '3. Teams Verify Early via bazelisk --strict / --migrate',
      summary: 'Teams opt in while still on the old LTS; --migrate bisects flags automatically to pinpoint exact breaking lines.',
      cmd: 'bazelisk --migrate test //...'
    },
    {
      step: 4,
      title: '4. Flag Flips to true in Next Major LTS (Zero Surprise!)',
      summary: 'Because every repo already fixed its BUILD/.bzl files in Step 3, bumping .bazelversion is a 1-line PR.',
      cmd: 'echo "9.3.3" > .bazelversion && bazel test //...'
    }
  ];

  const COMPAT_FLAGS = [
    {
      prefix: 'Stable APIs (Default)',
      color: '#3fb950',
      rule: 'Strictly backward-compatible across ALL minor/patch versions within a Major LTS.',
      prod: 'YES — safe for production & safety-qualified builds.'
    },
    {
      prefix: '--incompatible_* Flags',
      color: '#e3b341',
      rule: 'Gates upcoming breaking changes BEFORE a major release. Backported to current LTS with migration-<N> recipes.',
      prod: 'TEST EARLY via bazelisk --strict / --migrate; never ignore until EOL.'
    },
    {
      prefix: '--experimental_* Flags',
      color: '#f85149',
      rule: 'Unstable prototypes — semantics, names, or behavior can vanish without warning in any release.',
      prod: 'NEVER enable in production CI or safety-critical ECU release pipelines!'
    }
  ];

  const CODE_UPGRADE_PLAYBOOK = `# Enterprise Zero-Cliff Upgrade Playbook (/release/backward-compatibility)
buildifier --lint=fix -r .                     # 1. Auto-fix deprecated Starlark patterns
bazelisk --strict test //...                   # 2. Preview all upcoming incompatible flags
bazelisk --migrate test //...                  # 3. Bisect & isolate any failing flag automatically
echo "9.3.3" > .bazelversion                   # 4. Bump .bazelversion once clean
bazel mod deps --lockfile_mode=update          # 5. Refresh MODULE.bazel.lock deterministically`;

  const CODE_RULE_COMPAT = `# Ruleset Compatibility Best Practices (/release/rule-compatibility)
load("@bazel_features//:features.bzl", "bazel_features")

def _my_rule_impl(ctx):
    if bazel_features.cc.find_cpp_toolchain_has_mandatory_param:
        cc_toolchain = find_cpp_toolchain(ctx, mandatory = False)
    else:
        cc_toolchain = find_cpp_toolchain(ctx)
# Test every PR against [previous LTS, current LTS, rolling/HEAD]!`;

  const activeCompat = $derived(COMPAT_STAGES[compatStage] ?? COMPAT_STAGES[0]);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5 space-y-3">
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" size="sm" variant={tab === 'model' ? 'default' : 'outline'} onclick={() => (tab = 'model')}>
        1. LTS vs. Rolling Timeline
      </Button>
      <Button type="button" size="sm" variant={tab === 'compat' ? 'default' : 'outline'} onclick={() => (tab = 'compat')}>
        2. Backward Compatibility
      </Button>
      <Button type="button" size="sm" variant={tab === 'rule-matrix' ? 'default' : 'outline'} onclick={() => (tab = 'rule-matrix')}>
        3. Rule Compatibility Matrix
      </Button>
      <Button type="button" size="sm" variant={tab === 'playbook' ? 'default' : 'outline'} onclick={() => (tab = 'playbook')}>
        4. Zero-Cliff Playbook
      </Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">
      100% of bazel.build/release/*
    </Badge>
  </div>

  {#if tab === 'model'}
    <!-- 3-Year Swimlane Timeline SVG -->
    <svg viewBox="0 0 920 198" class="block h-auto w-full select-none" role="img" aria-label="3-year parallel LTS overlap and rolling release timeline">
      <!-- Time Axis -->
      <line x1="160" y1="22" x2="900" y2="22" stroke="#334155" stroke-width="1.5" />
      <text x="160" y="15" fill="#94a3b8" font-size="10.5" font-family="monospace">Month 0</text>
      <text x="395" y="15" fill="#94a3b8" font-size="10.5" font-family="monospace">Month 12</text>
      <text x="640" y="15" fill="#94a3b8" font-size="10.5" font-family="monospace">Month 24</text>
      <text x="850" y="15" fill="#94a3b8" font-size="10.5" font-family="monospace">Month 36</text>

      <!-- Track 1: Bazel 8 LTS -->
      <text x="12" y="62" fill="#e2e8f0" font-size="12" font-family="monospace" font-weight="700">Bazel 8 LTS</text>
      <rect x="160" y="38" width="240" height="36" rx="5" fill="rgba(63,185,80,0.22)" stroke="#3fb950" stroke-width="1.6" />
      <text x="280" y="60" text-anchor="middle" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">ACTIVE (~12 mo)</text>

      <rect x="404" y="38" width="430" height="36" rx="5" fill="rgba(227,179,65,0.18)" stroke="#e3b341" stroke-width="1.6" />
      <text x="619" y="60" text-anchor="middle" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">MAINTENANCE (~24 mo: Critical Security/Bug Patches)</text>

      <rect x="838" y="38" width="66" height="36" rx="5" fill="rgba(248,81,73,0.18)" stroke="#f85149" stroke-dasharray="4 3" />
      <text x="871" y="60" text-anchor="middle" fill="#f85149" font-size="11" font-family="monospace" font-weight="700">EOL</text>

      <!-- Track 2: Bazel 9 LTS (Overlaps!) -->
      <text x="12" y="114" fill="#7cc0ff" font-size="12" font-family="monospace" font-weight="700">Bazel 9 LTS</text>
      <rect x="404" y="90" width="240" height="36" rx="5" fill="rgba(63,185,80,0.22)" stroke="#3fb950" stroke-width="1.8" />
      <text x="524" y="112" text-anchor="middle" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">ACTIVE (~12 mo) · Overlap Window!</text>

      <rect x="648" y="90" width="256" height="36" rx="5" fill="rgba(227,179,65,0.18)" stroke="#e3b341" stroke-width="1.6" />
      <text x="776" y="112" text-anchor="middle" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">MAINTENANCE (~24 mo) →</text>

      <!-- Track 3: Rolling Releases -->
      <text x="12" y="164" fill="#c4b5fd" font-size="12" font-family="monospace" font-weight="700">Rolling (HEAD)</text>
      <line x1="160" y1="160" x2="900" y2="160" stroke="#6d5699" stroke-width="2" />
      {#each [180, 225, 270, 315, 360, 405, 450, 495, 540, 585, 630, 675, 720, 765, 810, 855] as cx (cx)}
        <circle {cx} cy="160" r="5" fill="#b392f0" />
      {/each}
      <text x="530" y="184" text-anchor="middle" fill="#c4b5fd" font-size="11" font-family="monospace">
        Bi-weekly preview from HEAD (synced w/ Blaze) → Run 1 nightly Canary CI job!
      </text>
    </svg>

    <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div class="rounded border border-l-[3px] border-border border-l-[#3fb950] bg-card p-3">
        <strong class="block text-[13.5px] text-[#3fb950]">LTS Track (Pin in .bazelversion for ECU Programs)</strong>
        <p class="mt-1 mb-0 text-[12.5px] text-muted-foreground">
          <GlossaryText text="New Major every 9–12 mo. Minor versions (9.1, 9.2) add backward-compatible features; patch versions fix critical bugs for up to ~3 years total." />
        </p>
      </div>
      <div class="rounded border border-l-[3px] border-border border-l-[#b392f0] bg-card p-3">
        <strong class="block text-[13.5px] text-[#c4b5fd]">Rolling Track (USE_BAZEL_VERSION=rolling / last_green)</strong>
        <p class="mt-1 mb-0 text-[12.5px] text-muted-foreground">
          <GlossaryText text="Preview builds (10.0.0-pre.20260401.1) shipped every ~2 weeks. Can break compatibility—perfect for non-blocking nightly Canary CI & bisecting!" />
        </p>
      </div>
    </div>

  {:else if tab === 'compat'}
    <!-- Interactive 4-Step --incompatible_* Lifecycle SVG -->
    <svg viewBox="0 0 920 116" class="block h-auto w-full select-none" role="img" aria-label="4-stage incompatible flag lifecycle">
      {#each COMPAT_STAGES as st, i (st.step)}
        {@const x = 10 + i * 228}
        {@const active = compatStage === i}
        {#if i < 3}
          <line x1={x + 210} y1="56" x2={x + 228} y2="56" stroke="#4c9aff" stroke-width="2" />
          <polygon points="{x + 228},56 {x + 220},52 {x + 220},60" fill="#4c9aff" />
        {/if}
        <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label={st.title} onclick={() => (compatStage = i)} onkeydown={activateOnKey(() => (compatStage = i))}>
          <rect
            {x}
            y="14"
            width="210"
            height="86"
            rx="7"
            fill={active ? 'rgba(76,154,255,0.22)' : 'rgba(30,41,59,0.55)'}
            stroke={active ? '#4c9aff' : '#334155'}
            stroke-width={active ? '2.4' : '1.4'}
          />
          <text x={x + 105} y="42" text-anchor="middle" fill={active ? '#7cc0ff' : '#cbd5e1'} font-size="11.5" font-family="monospace" font-weight="700">
            STEP {st.step}
          </text>
          <text x={x + 105} y="66" text-anchor="middle" fill="#fff" font-size="11.5" font-weight="600">
            {i === 0 ? 'Flag = false' : i === 1 ? 'Backport + Recipe' : i === 2 ? '--strict / --migrate' : 'Flip = true in Major'}
          </text>
          <text x={x + 105} y="86" text-anchor="middle" fill="#94a3b8" font-size="10">
            {active ? '▲ Inspecting' : 'Click stage'}
          </text>
        </g>
      {/each}
    </svg>

    <div class="rounded border border-l-[3px] border-border border-l-primary bg-card p-3">
      <strong class="block text-[13.5px]">{activeCompat.title}</strong>
      <p class="mt-1 mb-2 text-[12.5px] text-muted-foreground"><GlossaryText text={activeCompat.summary} /></p>
      <code class="block rounded bg-background px-2.5 py-1.5 font-mono text-[12px] text-[#3fb950]">$ {activeCompat.cmd}</code>
    </div>

    <div class="grid grid-cols-1 gap-2.5 md:grid-cols-3">
      {#each COMPAT_FLAGS as cf (cf.prefix)}
        <div class="rounded-md border border-border bg-card p-3" style="border-top: 3px solid {cf.color}">
          <strong class="block font-mono text-[12.5px]" style="color: {cf.color}">{cf.prefix}</strong>
          <p class="mt-1.5 mb-2 text-[12px] text-muted-foreground"><GlossaryText text={cf.rule} /></p>
          <div class="rounded bg-background px-2 py-1.5 text-[11.5px] text-foreground"><GlossaryText text={cf.prod} /></div>
        </div>
      {/each}
    </div>

  {:else if tab === 'rule-matrix'}
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap gap-1.5">
        <Button type="button" size="sm" variant="outline" class={matrixMode === 'manageable' ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400' : ''} onclick={() => (matrixMode = 'manageable')}>
          ✓ Manageable 2-Step Path (Bridge Release)
        </Button>
        <Button type="button" size="sm" variant="outline" class={matrixMode === 'cliff' ? 'border-red-500/50 bg-red-500/15 text-red-400' : ''} onclick={() => (matrixMode = 'cliff')}>
          ✕ Coupled Upgrade Cliff (BAD)
        </Button>
      </div>
      {#if matrixMode === 'manageable'}
        <div class="flex gap-1">
          <Button type="button" size="xs" variant={matrixStep === 0 ? 'default' : 'outline'} onclick={() => (matrixStep = 0)}>Start (8.x + 2.x)</Button>
          <Button type="button" size="xs" variant={matrixStep === 1 ? 'default' : 'outline'} onclick={() => (matrixStep = 1)}>PR 1: Rules 2→3</Button>
          <Button type="button" size="xs" variant={matrixStep === 2 ? 'default' : 'outline'} onclick={() => (matrixStep = 2)}>PR 2: Bazel 8→9</Button>
        </div>
      {/if}
    </div>

    <div class="overflow-x-auto rounded-md border border-border">
      <table class="w-full border-collapse text-center font-mono text-[12px]">
        <thead class="bg-card text-[11px] uppercase text-muted-foreground">
          <tr>
            <th class="border-b border-border px-3 py-2 text-left">Bazel LTS</th>
            <th class="border-b border-border px-3 py-2">rules_ecu 1.x</th>
            <th class="border-b border-border px-3 py-2">rules_ecu 2.x</th>
            <th class="border-b border-border px-3 py-2">rules_ecu 3.x</th>
            <th class="border-b border-border px-3 py-2">HEAD</th>
          </tr>
        </thead>
        <tbody>
          <tr class="border-t border-border">
            <td class="px-3 py-2 text-left font-bold">Bazel 7.x LTS</td>
            <td class="px-3 py-2 text-[#3fb950]">✅</td>
            <td class="px-3 py-2 text-[#f85149]">❌</td>
            <td class="px-3 py-2 text-[#f85149]">❌</td>
            <td class="px-3 py-2 text-[#f85149]">❌</td>
          </tr>
          <tr class="border-t border-border">
            <td class="px-3 py-2 text-left font-bold">Bazel 8.x LTS</td>
            <td class="px-3 py-2 text-[#f85149]">❌</td>
            <td class="px-3 py-2 {matrixMode === 'manageable' && matrixStep === 0 ? 'bg-primary/25 ring-2 ring-primary font-bold text-primary' : 'text-[#3fb950]'}">
              {matrixMode === 'manageable' && matrixStep === 0 ? '✅ START' : '✅'}
            </td>
            <td class="px-3 py-2 font-bold {matrixMode === 'manageable' ? (matrixStep === 1 ? 'bg-emerald-500/25 ring-2 ring-emerald-400 text-[#3fb950]' : 'text-[#3fb950]') : 'bg-red-500/20 text-[#f85149]'}">
              {matrixMode === 'manageable' ? (matrixStep === 1 ? '✅ STEP 1 (BRIDGE)' : '✅ Bridge') : '❌ CLIFF!'}
            </td>
            <td class="px-3 py-2 text-[#f85149]">❌</td>
          </tr>
          <tr class="border-t border-border">
            <td class="px-3 py-2 text-left font-bold">Bazel 9.x LTS</td>
            <td class="px-3 py-2 text-[#f85149]">❌</td>
            <td class="px-3 py-2 text-[#f85149]">❌</td>
            <td class="px-3 py-2 {matrixMode === 'manageable' && matrixStep === 2 ? 'bg-emerald-500/25 ring-2 ring-emerald-400 font-bold text-[#3fb950]' : 'text-[#3fb950]'}">
              {matrixMode === 'manageable' && matrixStep === 2 ? '✅ STEP 2 (DONE!)' : '✅'}
            </td>
            <td class="px-3 py-2 text-[#3fb950]">✅</td>
          </tr>
        </tbody>
      </table>
    </div>

    <CodeBlock variant="good" filename="Ruleset Compatibility Best Practices (@bazel_features)" code={CODE_RULE_COMPAT} />

  {:else}
    <!-- 5-Step Upgrade Conveyor SVG -->
    <svg viewBox="0 0 920 108" class="block h-auto w-full select-none" role="img" aria-label="5-step zero-cliff upgrade conveyor">
      {#each [
        { n: '1. Lint Fix', sub: 'buildifier --lint=fix', color: '#4c9aff' },
        { n: '2. Strict Check', sub: 'bazelisk --strict', color: '#e3b341' },
        { n: '3. Auto-Bisect', sub: 'bazelisk --migrate', color: '#b392f0' },
        { n: '4. Bump Pin', sub: '.bazelversion -> 9.3.3', color: '#3fb950' },
        { n: '5. Lockfile', sub: 'bazel mod deps', color: '#3fb950' }
      ] as s, i (s.n)}
        {@const x = 10 + i * 182}
        {#if i < 4}
          <line x1={x + 166} y1="54" x2={x + 182} y2="54" stroke="#94a3b8" stroke-width="2" />
          <polygon points="{x + 182},54 {x + 175},50 {x + 175},58" fill="#94a3b8" />
        {/if}
        <rect {x} y="16" width="166" height="76" rx="6" fill="rgba(30,41,59,0.6)" stroke={s.color} stroke-width="1.6" />
        <text x={x + 83} y="46" text-anchor="middle" fill={s.color} font-size="12" font-family="monospace" font-weight="700">{s.n}</text>
        <text x={x + 83} y="70" text-anchor="middle" fill="#e2e8f0" font-size="10.5" font-family="monospace">{s.sub}</text>
      {/each}
    </svg>

    <CodeBlock variant="good" filename="Zero-Cliff Upgrade & Bisect Playbook" code={CODE_UPGRADE_PLAYBOOK} />
  {/if}
</div>
