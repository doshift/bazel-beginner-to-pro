<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';

  let hallucinationSim = $state<boolean>(false);

  const METRICS = [
    { label: 'Workflow Completion %', value: '94%', note: 'Repos reaching green build + ELF parity', color: '#3fb950' },
    { label: 'PR Acceptance / Edit Ratio', value: '88%', note: 'Merged with <10% human diff edits', color: '#4c9aff' },
    { label: 'Hallucinations Caught by Oracle', value: '100%', note: 'Blocked before hitting senior reviewers', color: '#e3b341' },
    { label: 'Median Time Saved / Repo', value: '14 hrs', note: 'Tracked via BEP + PR cycle-time telemetry', color: '#b392f0' }
  ];

  const AGENT_CODE = `# Deterministically Gated AI Migration Loop (gated_agent.py)
facts = extract_compile_commands_ast(legacy_make_repo)    # 1. Ground truth (never guess!)
pr_draft = llm.propose_build_files(facts, GOLDEN_MACRO)   # 2. Uses ivi_component() Symbolic Macro
for gate in ["buildifier --mode=check", "bazel build //...", "bazel test //...", "verify_elf_parity.py"]:
    run_or_feed_exact_error_back_to_llm(gate)             # 3. Auto-retry loop before human review!`;
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5 space-y-3.5">
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <span class="font-semibold text-[13.5px]">Deterministically Gated AI Make-to-Bazel Migration &amp; ROI Loop</span>
    <div class="flex flex-wrap gap-1.5">
      <Button type="button" onclick={() => (hallucinationSim = false)} size="sm" variant="outline" class={!hallucinationSim ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25' : ''}>
        ✓ Happy Path (Passes Oracle)
      </Button>
      <Button type="button" onclick={() => (hallucinationSim = true)} size="sm" variant="outline" class={hallucinationSim ? 'border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/25' : ''}>
        ⚡ Simulate LLM Hallucination
      </Button>
    </div>
  </div>

  <!-- Crisp 4-Station SVG With Retry Loop -->
  <svg viewBox="0 0 920 210" class="block h-auto w-full select-none" role="img" aria-label="Deterministically gated AI migration loop">
    <!-- Stage 1 -->
    <rect x="10" y="22" width="186" height="106" rx="7" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.6" />
    <text x="103" y="45" text-anchor="middle" fill="#7cc0ff" font-size="11" font-family="monospace" font-weight="700">1. GROUND TRUTH</text>
    <text x="103" y="68" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">AST &amp; Compile DB</text>
    <text x="103" y="90" text-anchor="middle" fill="#cbd5e1" font-size="11">Real srcs, headers &amp; flags</text>
    <text x="103" y="109" text-anchor="middle" fill="#94a3b8" font-size="10">(Zero raw guesswork)</text>

    <line x1="196" y1="75" x2="226" y2="75" stroke="#94a3b8" stroke-width="2" />
    <polygon points="226,75 218,71 218,79" fill="#94a3b8" />

    <!-- Stage 2 -->
    <rect x="228" y="22" width="196" height="106" rx="7" fill="rgba(179,146,240,0.16)" stroke="#b392f0" stroke-width="1.6" />
    <text x="326" y="45" text-anchor="middle" fill="#c4b5fd" font-size="11" font-family="monospace" font-weight="700">2. UNTRUSTED PROPOSER</text>
    <text x="326" y="68" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">AI Coding Agent</text>
    <text x="326" y="90" text-anchor="middle" fill="#cbd5e1" font-size="11">Drafts BUILD.bazel with</text>
    <text x="326" y="109" text-anchor="middle" fill="#c4b5fd" font-size="10.5">Golden Symbolic Macros</text>

    <line x1="424" y1="75" x2="454" y2="75" stroke="#94a3b8" stroke-width="2" />
    <polygon points="454,75 446,71 446,79" fill="#94a3b8" />

    <!-- Stage 3: Oracle -->
    <rect
      x="456"
      y="12"
      width="244"
      height="126"
      rx="7"
      fill={hallucinationSim ? 'rgba(248,81,73,0.16)' : 'rgba(63,185,80,0.16)'}
      stroke={hallucinationSim ? '#f85149' : '#3fb950'}
      stroke-width="2"
    />
    <text x="578" y="34" text-anchor="middle" fill={hallucinationSim ? '#f85149' : '#3fb950'} font-size="11.5" font-family="monospace" font-weight="700">
      3. BAZEL DETERMINISTIC ORACLE
    </text>
    <text x="472" y="56" fill="#3fb950" font-size="11.5" font-family="monospace">✓ buildifier --mode=check</text>
    <text x="472" y="77" fill={hallucinationSim ? '#f85149' : '#3fb950'} font-size="11.5" font-family="monospace" font-weight={hallucinationSim ? '700' : '400'}>
      {hallucinationSim ? '✕ bazel build: INVALID DEP!' : '✓ bazel build (strict DAG)'}
    </text>
    <text x="472" y="98" fill={hallucinationSim ? '#94a3b8' : '#3fb950'} font-size="11.5" font-family="monospace">
      {hallucinationSim ? '· bazel test (blocked)' : '✓ bazel test (SIL suite)'}
    </text>
    <text x="472" y="119" fill={hallucinationSim ? '#94a3b8' : '#3fb950'} font-size="11.5" font-family="monospace">
      {hallucinationSim ? '· ELF parity (blocked)' : '✓ verify_elf_parity.py'}
    </text>

    <line
      x1="700"
      y1="75"
      x2="730"
      y2="75"
      stroke={hallucinationSim ? '#64748b' : '#3fb950'}
      stroke-width="2"
      stroke-dasharray={hallucinationSim ? '4 3' : undefined}
    />
    <polygon points="730,75 722,71 722,79" fill={hallucinationSim ? '#64748b' : '#3fb950'} />

    <!-- Stage 4: Outcome -->
    <rect
      x="732"
      y="22"
      width="178"
      height="106"
      rx="7"
      fill={hallucinationSim ? 'rgba(30,41,59,0.75)' : 'rgba(63,185,80,0.18)'}
      stroke={hallucinationSim ? '#64748b' : '#3fb950'}
      stroke-width="1.8"
    />
    <text x="821" y="45" text-anchor="middle" fill={hallucinationSim ? '#94a3b8' : '#3fb950'} font-size="11" font-family="monospace" font-weight="700">4. HUMAN MERGE</text>
    <text x="821" y="70" text-anchor="middle" fill="#fff" font-size="13" font-weight="700">
      {hallucinationSim ? '🛡 PR BLOCKED' : 'Clean PR Ready'}
    </text>
    <text x="821" y="94" text-anchor="middle" fill="#cbd5e1" font-size="11">
      {hallucinationSim ? 'Zero noise sent' : 'Zero hallucinated'}
    </text>
    <text x="821" y="111" text-anchor="middle" fill="#cbd5e1" font-size="11">
      {hallucinationSim ? 'to engineers!' : 'deps or flags'}
    </text>

    <!-- Auto-Retry Curved Loop (Highlighted when Hallucination Sim is ON) -->
    {#if hallucinationSim}
      <path d="M 578 138 L 578 180 L 326 180 L 326 132" fill="none" stroke="#f85149" stroke-width="2.4" />
      <polygon points="326,129 321,138 331,138" fill="#f85149" />
      <rect x="348" y="165" width="212" height="24" rx="4" fill="#181c24" stroke="#f85149" />
      <text x="454" y="181" text-anchor="middle" fill="#f85149" font-size="11" font-family="monospace" font-weight="700">AUTO-RETRY WITH BAZEL ERROR</text>
    {:else}
      <text x="460" y="176" text-anchor="middle" fill="#64748b" font-size="11.5" font-family="monospace">
        Click "Simulate LLM Hallucination" above to see Bazel catch a fake target automatically ↑
      </text>
    {/if}
  </svg>

  <!-- Executive ROI Dashboard Cards -->
  <div>
    <div class="mb-2 flex items-center justify-between">
      <span class="font-mono text-[11px] font-bold uppercase text-primary">Measurable AI Quality &amp; Executive ROI Telemetry (VP Dashboard)</span>
      <Badge variant="outline" class="font-mono text-[10px]">Backed by BEP + Git</Badge>
    </div>
    <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
      {#each METRICS as m (m.label)}
        <div class="rounded border border-border bg-card p-3" style="border-top: 3px solid {m.color}">
          <div class="font-mono text-[20px] font-bold" style="color: {m.color}">{m.value}</div>
          <div class="text-[12.5px] font-semibold text-foreground">{m.label}</div>
          <div class="text-[11.5px] text-muted-foreground"><GlossaryText text={m.note} /></div>
        </div>
      {/each}
    </div>
  </div>

  <CodeBlock variant="good" filename="Closed-Loop Oracle Pattern" code={AGENT_CODE} />
</div>
