<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  let normalized = $state<boolean>(true);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <span class="font-semibold text-[13px]">3-Phase Migration, ELF Binary Parity & SIL/HIL Boundary</span>
    <Button type="button" onclick={() => (normalized = !normalized)} size="sm" variant="outline" class={normalized ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 hover:text-emerald-300 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25' : 'border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:text-red-300 dark:border-red-500/50 dark:bg-red-500/15 dark:hover:bg-red-500/25'}>
      {normalized ? '✓ Normalized ELF Parity (PASS)' : '✕ Naive sha256sum Comparison (FAILS!)'}
    </Button>
  </div>

  <svg viewBox="0 0 860 330" class="block h-auto w-full select-none" role="img" aria-label="Make to Bazel Migration and Parity Architecture">
    <!-- Top Row: 3 Phases -->
    <rect x="20" y="16" width="250" height="84" rx="6" fill="#21262f" stroke="#4c9aff" stroke-width="2" />
    <text x="145" y="40" fill="#4c9aff" font-size="10.5" font-family="monospace" text-anchor="middle">PHASE 1 · FOUNDATION</text>
    <text x="145" y="61" fill="#fff" font-size="12.5" font-weight="600" text-anchor="middle">Pin Toolchains & Assess</text>
    <text x="145" y="81" fill="#94a3b8" font-size="10.5" text-anchor="middle">Package compilers + score Make repos</text>

    <rect x="305" y="16" width="250" height="84" rx="6" fill="rgba(227,179,65,0.12)" stroke="#e3b341" stroke-width="2" />
    <text x="430" y="40" fill="#e3b341" font-size="10.5" font-family="monospace" text-anchor="middle">PHASE 2 · 2-4 WK SHADOW</text>
    <text x="430" y="61" fill="#fff" font-size="12.5" font-weight="600" text-anchor="middle">Dual CI Shadow Parity</text>
    <text x="430" y="81" fill="#94a3b8" font-size="10.5" text-anchor="middle">Make vs Bazel ELF + SIL verification</text>

    <rect x="590" y="16" width="250" height="84" rx="6" fill="rgba(63,185,80,0.12)" stroke="#3fb950" stroke-width="2" />
    <text x="715" y="40" fill="#3fb950" font-size="10.5" font-family="monospace" text-anchor="middle">PHASE 3 · HARD RETIRE</text>
    <text x="715" y="61" fill="#fff" font-size="12.5" font-weight="600" text-anchor="middle">Cutover & Delete Make</text>
    <text x="715" y="81" fill="#94a3b8" font-size="10.5" text-anchor="middle">Delete Makefiles within 1 sprint</text>

    <line x1="270" y1="58" x2="305" y2="58" stroke="#64748b" stroke-width="2" />
    <line x1="555" y1="58" x2="590" y2="58" stroke="#64748b" stroke-width="2" />

    <!-- Bottom Left: Binary Parity Box -->
    <rect x="20" y="124" width="410" height="190" rx="6" fill="#181c23" stroke={normalized ? '#3fb950' : '#f85149'} stroke-width="2" />
    <text x="36" y="148" fill={normalized ? '#3fb950' : '#f85149'} font-size="11" font-family="monospace">
      {normalized ? '✓ NORMALIZED ELF PARITY CHECK' : '✕ RAW SHA-256 CHECK (FALSE FAILURE)'}
    </text>

    {#if normalized}
      <rect x="36" y="164" width="170" height="32" rx="4" fill="#1e2d24" stroke="#3fb950" />
      <text x="121" y="184" fill="#3fb950" font-size="11" text-anchor="middle">.text (Machine Code) ==</text>
      <rect x="220" y="164" width="190" height="32" rx="4" fill="#1e2d24" stroke="#3fb950" />
      <text x="315" y="184" fill="#3fb950" font-size="11" text-anchor="middle">.rodata & .data ==</text>
      <rect x="36" y="208" width="170" height="32" rx="4" fill="#1e2d24" stroke="#3fb950" />
      <text x="121" y="228" fill="#3fb950" font-size="11" text-anchor="middle">Symbol Table + .a2l ==</text>
      <rect x="220" y="208" width="190" height="32" rx="4" fill="#21262f" stroke="#4c9aff" />
      <text x="315" y="228" fill="#4c9aff" font-size="10.5" text-anchor="middle">-ffile-prefix-map + ZERO_AR_DATE</text>
      <text x="36" y="272" fill="#cbd5e1" font-size="11.5">Strips non-deterministic paths/timestamps so CI proves</text>
      <text x="36" y="292" fill="#3fb950" font-size="11.5" font-weight="600">true functional & safety parity automatically on every PR.</text>
    {:else}
      <rect x="36" y="164" width="374" height="30" rx="4" fill="rgba(248,81,73,0.16)" stroke="#f85149" />
      <text x="223" y="183" fill="#f85149" font-size="11" text-anchor="middle">MISMATCH #1: __DATE__ / __TIME__ differs every second</text>
      <rect x="36" y="204" width="374" height="30" rx="4" fill="rgba(248,81,73,0.16)" stroke="#f85149" />
      <text x="223" y="223" fill="#f85149" font-size="11" text-anchor="middle">MISMATCH #2: DWARF debug embeds /home/make vs bazel-out/</text>
      <rect x="36" y="244" width="374" height="30" rx="4" fill="rgba(248,81,73,0.16)" stroke="#f85149" />
      <text x="223" y="263" fill="#f85149" font-size="11" text-anchor="middle">MISMATCH #3: ar archive embeds file mtime headers</text>
      <text x="36" y="298" fill="#94a3b8" font-size="11">Toggle "Normalized ELF Parity" above to see the fix.</text>
    {/if}

    <!-- Bottom Right: SIL vs HIL & Provenance -->
    <rect x="450" y="124" width="390" height="190" rx="6" fill="#181c23" stroke="#b392f0" stroke-width="2" />
    <text x="466" y="148" fill="#b392f0" font-size="11" font-family="monospace">TESTING BOUNDARY & ISO 26262 PROVENANCE</text>

    <rect x="466" y="164" width="170" height="62" rx="5" fill="rgba(63,185,80,0.12)" stroke="#3fb950" />
    <text x="551" y="189" fill="#3fb950" font-size="11.5" font-weight="600" text-anchor="middle">Inside bazel test</text>
    <text x="551" y="209" fill="#cbd5e1" font-size="10.5" text-anchor="middle">Unit + SIL (Cached & RBE)</text>

    <rect x="654" y="164" width="170" height="62" rx="5" fill="rgba(227,179,65,0.12)" stroke="#e3b341" />
    <text x="739" y="189" fill="#e3b341" font-size="11.5" font-weight="600" text-anchor="middle">Decoupled HIL Rig</text>
    <text x="739" y="209" fill="#cbd5e1" font-size="10.5" text-anchor="middle">Consumes Signed Bundle</text>

    <rect x="466" y="242" width="358" height="54" rx="5" fill="#21262f" stroke="#4c9aff" />
    <text x="645" y="264" fill="#4c9aff" font-size="11" font-weight="600" text-anchor="middle">BEP + Pinned Toolchain Digests -> SLSA / SBOM</text>
    <text x="645" y="283" fill="#94a3b8" font-size="10" text-anchor="middle">Cryptographic link: Git SHA + Compiler + Flags + SIL/HIL Evidence</text>
  </svg>
</div>
