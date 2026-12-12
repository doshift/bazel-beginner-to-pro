<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import FlowDiagram from '#lib/components/diagram/FlowDiagram.svelte';
  import { paritySpec } from '#lib/diagrams/parity';
  let normalized = $state<boolean>(true);
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <span class="font-semibold text-[13px]">3-Phase Migration, ELF Binary Parity & SIL/HIL Boundary</span>
    <Button type="button" onclick={() => (normalized = !normalized)} size="sm" variant="outline" class={normalized ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 hover:text-emerald-300 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25' : 'border-red-500/50 bg-red-500/15 text-red-400 hover:bg-red-500/25 hover:text-red-300 dark:border-red-500/50 dark:bg-red-500/15 dark:hover:bg-red-500/25'}>
      {normalized ? '✓ Normalized ELF Parity (PASS)' : '✕ Naive sha256sum Comparison (FAILS!)'}
    </Button>
  </div>

  <FlowDiagram spec={paritySpec(normalized)} />
</div>
