<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';

  let normalized = $state<boolean>(true);

  const ELF_ROWS = $derived([
    {
      section: '.text (Machine Code)',
      naiveOk: true,
      normOk: true,
      detail: 'Identical ARM/x86 instructions emitted by pinned compiler'
    },
    {
      section: '.rodata & .data',
      naiveOk: true,
      normOk: true,
      detail: 'Identical routing tables & calibration constants'
    },
    {
      section: 'Symbol Table & .a2l',
      naiveOk: true,
      normOk: true,
      detail: 'Matching ECU measurement & symbol addresses'
    },
    {
      section: '__DATE__ / __TIME__ macros',
      naiveOk: false,
      normOk: true,
      detail: normalized ? 'Isolated into release --stamp linkstamp; banned via -Werror=date-time' : 'MISMATCH: changes every second!'
    },
    {
      section: 'DWARF Debug File Paths',
      naiveOk: false,
      normOk: true,
      detail: normalized ? 'Map each real source root to the same recorded path.' : 'MISMATCH: /home/make/ vs bazel-out/'
    },
    {
      section: 'Static Archive (.a) Timestamps',
      naiveOk: false,
      normOk: true,
      detail: normalized ? 'Deterministic zeroed headers via ZERO_AR_DATE=1' : 'MISMATCH: ar embeds build clock mtime'
    }
  ]);

  const PARITY_CMD = `# In hands-on-lab/ on Linux, with LLVM tools and matching compiler settings:
make && bazel build //app:ecu_sim
llvm-objcopy -O binary --only-section=.text build/ecu_sim make.text
llvm-objcopy -O binary --only-section=.text bazel-bin/app/ecu_sim bazel.text
sha256sum make.text bazel.text
# A difference needs investigation. A match checks this section, not the board.`;
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5 space-y-3.5">
  <p class="text-sm"><GlossaryText text="The two comparisons below are simulated examples showing how Bazel proves binary parity when migrating existing C++ daemons from Yocto or Make into the Bazel IVI image partition. Practice live Make-vs-Bazel parity inside hands-on-lab/." /></p>
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <span class="font-semibold text-[13.5px]">3-Phase Fleet Rollout, ELF Binary Parity &amp; SIL/HIL Boundary</span>
    <Button
      type="button"
      onclick={() => (normalized = !normalized)}
      size="sm"
      variant="outline"
      class={normalized
        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
        : 'border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/25'}
    >
      {normalized ? '✓ Normalized ELF Parity (PASS)' : '✕ Naive sha256sum Comparison (FALSE FAIL!)'}
    </Button>
  </div>

  <!-- Visual 1: 3-Phase Cutover Timeline SVG -->
  <svg viewBox="0 0 920 112" class="block h-auto w-full select-none" role="img" aria-label="3-phase Make to Bazel migration timeline">
    <rect x="8" y="12" width="280" height="84" rx="7" fill="rgba(76,154,255,0.16)" stroke="#4c9aff" stroke-width="1.6" />
    <text x="22" y="34" fill="#7cc0ff" font-size="11" font-family="monospace" font-weight="700">PHASE 1 · PREPARE</text>
    <text x="22" y="56" fill="#fff" font-size="12.5" font-weight="600">Pin Toolchains &amp; Score Repos</text>
    <text x="22" y="76" fill="#cbd5e1" font-size="11">Wrap compilers in Bzlmod + pick pilot</text>

    <line x1="288" y1="54" x2="318" y2="54" stroke="#94a3b8" stroke-width="2" />
    <polygon points="318,54 310,50 310,58" fill="#94a3b8" />

    <rect x="320" y="12" width="280" height="84" rx="7" fill="rgba(227,179,65,0.16)" stroke="#e3b341" stroke-width="1.6" />
    <text x="334" y="34" fill="#e3b341" font-size="11" font-family="monospace" font-weight="700">PHASE 2 · 2–4 WK SHADOW CI</text>
    <text x="334" y="56" fill="#fff" font-size="12.5" font-weight="600">Dual Make + Bazel ELF Parity</text>
    <text x="334" y="76" fill="#cbd5e1" font-size="11">Prove byte-equal .text + SIL on every PR</text>

    <line x1="600" y1="54" x2="630" y2="54" stroke="#3fb950" stroke-width="2" />
    <polygon points="630,54 622,50 622,58" fill="#3fb950" />

    <rect x="632" y="12" width="280" height="84" rx="7" fill="rgba(63,185,80,0.18)" stroke="#3fb950" stroke-width="1.8" />
    <text x="646" y="34" fill="#3fb950" font-size="11" font-family="monospace" font-weight="700">PHASE 3 · HARD CUTOVER</text>
    <text x="646" y="56" fill="#fff" font-size="12.5" font-weight="600">Flip Release &amp; Delete Make</text>
    <text x="646" y="76" fill="#cbd5e1" font-size="11">Remove Makefiles within 1 sprint (zero rot!)</text>
  </svg>

  <!-- Visual 2: Interactive ELF Section Parity Comparison -->
  <div class="rounded-md border bg-card p-3 {normalized ? 'border-[#3fb950]/50' : 'border-[#f85149]/50'}">
    <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
      <strong class="text-[13px] font-mono {normalized ? 'text-[#3fb950]' : 'text-[#f85149]'}">
        {normalized ? '✓ Normalized ELF Verification: make_out/ecu.elf == bazel-bin/ecu.elf' : '✕ Raw sha256sum(ecu.elf): 3 Volatile Noise Fields Fail!'}
      </strong>
      <Badge variant="outline" class="font-mono text-[10.5px]">{normalized ? 'Example: selected checks match' : 'Example: inspect differences'}</Badge>
    </div>
    <div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
      {#each ELF_ROWS as r (r.section)}
        {@const ok = normalized ? r.normOk : r.naiveOk}
        <div class="rounded border px-2.5 py-2 {ok ? 'border-[#3fb950]/40 bg-[#3fb950]/10' : 'border-[#f85149]/50 bg-[#f85149]/15'}">
          <div class="flex items-center justify-between gap-1 font-mono text-[11.5px] font-bold {ok ? 'text-[#3fb950]' : 'text-[#f85149]'}">
            <span>{r.section}</span>
            <span>{ok ? '==' : '!='}</span>
          </div>
          <p class="mt-0.5 mb-0 text-[11.5px] text-muted-foreground"><GlossaryText text={r.detail} /></p>
        </div>
      {/each}
    </div>
  </div>

  <!-- Visual 3: SIL vs Decoupled HIL Split + ISO 26262 Provenance -->
  <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
    <div class="rounded border border-l-[3px] border-border border-l-[#3fb950] bg-card p-3">
      <div class="mb-1 font-mono text-[11px] font-bold uppercase text-[#3fb950]">Inside bazel test //… (Fast &amp; Cached)</div>
      <p class="m-0 text-[12.5px] text-muted-foreground">
        <GlossaryText text="Unit tests + full multi-ECU SIL simulations run hermetically in parallel across laptops and RBE workers with cached PASS results." />
      </p>
    </div>
    <div class="rounded border border-l-[3px] border-border border-l-[#e3b341] bg-card p-3">
      <div class="mb-1 font-mono text-[11px] font-bold uppercase text-[#e3b341]">Outside Bazel: hardware test and sign-off</div>
      <p class="m-0 text-[12.5px] text-muted-foreground">
        <GlossaryText text="The supplied hil_release_bundle seals the 1-image tarball (ivi_system_bundle.tar), demo runtime binary, and IPC header. A production fleet pipeline attaches signing/SLSA attestations and schedules physical cockpit display benches outside bazel test." />
      </p>
    </div>
  </div>

  <CodeBlock variant="good" filename="Shadow Parity Section-Hash Verification" code={PARITY_CMD} />
</div>
