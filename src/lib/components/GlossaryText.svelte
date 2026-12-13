<script lang="ts">
  import { glossaryTooltip } from '#lib/stores/glossaryTooltip.svelte';
  import { tokenizeGlossary } from '#lib/utils/glossaryMatch';

  interface Props {
    text: string;
    maxPerTerm?: number;
    readOnly?: boolean;
  }

  let { text, maxPerTerm = 1, readOnly = false }: Props = $props();

  const segments = $derived(tokenizeGlossary(text, { maxPerTerm }));
</script>

{#if readOnly}{text}{:else}{#each segments as seg, i (i)}{#if seg.kind === 'text'}{seg.text}{:else}<span
      role="button"
      tabindex="0"
      class="glossary-term"
      data-glossary-term={seg.termId}
      onmouseenter={(e) => glossaryTooltip.open(seg.termId, e.currentTarget)}
      onmouseleave={() => glossaryTooltip.scheduleClose()}
      onfocus={(e) => glossaryTooltip.open(seg.termId, e.currentTarget)}
      onblur={() => glossaryTooltip.scheduleClose()}
      onclick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        glossaryTooltip.togglePin(seg.termId, e.currentTarget);
      }}
      onkeydown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          glossaryTooltip.togglePin(seg.termId, e.currentTarget);
        }
      }}>{seg.text}</span
    >{/if}{/each}{/if}
