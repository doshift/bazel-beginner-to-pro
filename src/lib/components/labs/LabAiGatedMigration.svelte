<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  let hallucinationSim = $state<boolean>(false);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <span class="font-semibold text-[13px]">Deterministically Gated AI Make-to-Bazel Migration & Eval Loop</span>
    <div class="flex gap-1.5">
      <Button type="button" onclick={() => (hallucinationSim = false)} size="sm" variant="outline" class={!hallucinationSim ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 hover:text-emerald-300 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25' : ''}>
        ✓ Happy Path (Passes Oracle)
      </Button>
      <Button type="button" onclick={() => (hallucinationSim = true)} size="sm" variant="outline" class={hallucinationSim ? 'border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:text-red-300 dark:border-red-500/50 dark:bg-red-500/15 dark:hover:bg-red-500/25' : ''}>
        ⚡ Simulate LLM Hallucination
      </Button>
    </div>
  </div>

  <svg viewBox="0 0 860 315" class="block h-auto w-full select-none" role="img" aria-label="Deterministically Gated AI Migration Pipeline">
    <defs>
      <marker id="aiarr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
      </marker>
    </defs>

    <!-- Stage 1: Deterministic AST Grounding -->
    <rect x="20" y="45" width="165" height="105" rx="6" fill="#21262f" stroke="#4c9aff" stroke-width="2" />
    <text x="102" y="70" fill="#4c9aff" font-size="10" font-family="monospace" text-anchor="middle">1. GROUND TRUTH</text>
    <text x="102" y="92" fill="#fff" font-size="12.5" font-weight="600" text-anchor="middle">AST & Compile DB</text>
    <text x="102" y="112" fill="#94a3b8" font-size="10" text-anchor="middle">Extracts real srcs,</text>
    <text x="102" y="128" fill="#94a3b8" font-size="10" text-anchor="middle">headers & flags</text>

    <!-- Stage 2: Coding Agent -->
    <rect x="220" y="45" width="175" height="105" rx="6" fill="rgba(179,146,240,0.14)" stroke="#b392f0" stroke-width="2" />
    <text x="307" y="70" fill="#b392f0" font-size="10" font-family="monospace" text-anchor="middle">2. UNTRUSTED PROPOSER</text>
    <text x="307" y="92" fill="#fff" font-size="12.5" font-weight="600" text-anchor="middle">AI Coding Agent</text>
    <text x="307" y="112" fill="#cbd5e1" font-size="10" text-anchor="middle">Drafts BUILD.bazel using</text>
    <text x="307" y="128" fill="#cbd5e1" font-size="10" text-anchor="middle">Golden Symbolic Macros</text>

    <!-- Stage 3: Deterministic Bazel Oracle -->
    <rect x="430" y="30" width="215" height="135" rx="7" fill={hallucinationSim ? 'rgba(248,81,73,0.14)' : 'rgba(63,185,80,0.14)'} stroke={hallucinationSim ? '#f85149' : '#3fb950'} stroke-width="2.5" />
    <text x="537" y="54" fill={hallucinationSim ? '#f85149' : '#3fb950'} font-size="10.5" font-family="monospace" text-anchor="middle">3. DETERMINISTIC ORACLE</text>
    <text x="537" y="76" fill="#e8ecf3" font-size="11.5" text-anchor="middle">✓ buildifier --mode=check</text>
    <text x="537" y="96" fill={hallucinationSim ? '#f85149' : '#3fb950'} font-size="11.5" font-weight="600" text-anchor="middle">
      {hallucinationSim ? '✕ bazel build: INVALID DEP!' : '✓ bazel build (strict DAG)'}
    </text>
    <text x="537" y="116" fill={hallucinationSim ? '#64748b' : '#e8ecf3'} font-size="11.5" text-anchor="middle">
      {hallucinationSim ? '· bazel test (blocked)' : '✓ bazel test (SIL suite)'}
    </text>
    <text x="537" y="136" fill={hallucinationSim ? '#64748b' : '#e8ecf3'} font-size="11.5" text-anchor="middle">
      {hallucinationSim ? '· ELF parity (blocked)' : '✓ verify_elf_parity.py'}
    </text>

    <!-- Stage 4: Human PR Review -->
    <rect x="680" y="45" width="160" height="105" rx="6" fill={hallucinationSim ? '#1a1e25' : 'rgba(63,185,80,0.12)'} stroke={hallucinationSim ? '#334155' : '#3fb950'} stroke-width="2" />
    <text x="760" y="70" fill={hallucinationSim ? '#64748b' : '#3fb950'} font-size="10" font-family="monospace" text-anchor="middle">4. HUMAN MERGE</text>
    <text x="760" y="95" fill={hallucinationSim ? '#64748b' : '#fff'} font-size="12.5" font-weight="600" text-anchor="middle">
      {hallucinationSim ? 'PR BLOCKED' : 'Clean PR Ready'}
    </text>
    <text x="760" y="118" fill="#94a3b8" font-size="10" text-anchor="middle">
      {hallucinationSim ? 'Zero noise sent to devs!' : 'Zero hallucinated deps'}
    </text>

    <!-- Arrows -->
    <line x1="185" y1="98" x2="220" y2="98" stroke="#64748b" stroke-width="2" marker-end="url(#aiarr)" />
    <line x1="395" y1="98" x2="430" y2="98" stroke="#64748b" stroke-width="2" marker-end="url(#aiarr)" />
    <line x1="645" y1="98" x2="680" y2="98" stroke={hallucinationSim ? '#334155' : '#3fb950'} stroke-width="2" stroke-dasharray={hallucinationSim ? '4 4' : 'none'} marker-end="url(#aiarr)" />

    {#if hallucinationSim}
      <!-- Retry Loop Back -->
      <path d="M 537 165 L 537 195 L 307 195 L 307 154" fill="none" stroke="#f85149" stroke-width="2.2" marker-end="url(#aiarr)" />
      <rect x="332" y="182" width="180" height="22" rx="4" fill="#3a1618" stroke="#f85149" />
      <text x="422" y="197" fill="#f85149" font-size="10" font-family="monospace" text-anchor="middle">AUTO-RETRY WITH BAZEL ERROR</text>
    {/if}

    <!-- Bottom Executive Eval Bar -->
    <rect x="20" y="226" width="820" height="70" rx="6" fill="#181c23" stroke="#4c9aff" />
    <text x="36" y="248" fill="#4c9aff" font-size="10.5" font-family="monospace">MEASURABLE AI QUALITY & ROI TELEMETRY (VP DASHBOARD)</text>
    <text x="36" y="276" fill="#3fb950" font-size="12" font-weight="600">Workflow Completion %</text>
    <text x="235" y="276" fill="#e8ecf3" font-size="12" font-weight="600">PR Acceptance / Edit Ratio</text>
    <text x="455" y="276" fill="#e3b341" font-size="12" font-weight="600">Hallucination Rate (Oracle)</text>
    <text x="675" y="276" fill="#b392f0" font-size="12" font-weight="600">Median Time Saved</text>
  </svg>
</div>
