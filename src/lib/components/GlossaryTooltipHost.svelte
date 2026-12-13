<script lang="ts">
  import { onMount } from 'svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { glossaryTooltip } from '#lib/stores/glossaryTooltip.svelte';

  let cardEl = $state<HTMLElement | null>(null);

  const pos = $derived.by(() => {
    const rect = glossaryTooltip.rect;
    if (!rect || typeof window === 'undefined') {
      return { width: 340, left: 16, placeAbove: true, topPx: 0, bottomPx: 0 };
    }
    const width = Math.min(350, window.innerWidth - 24);
    const center = rect.left + rect.width / 2;
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, center - width / 2));
    const placeAbove = rect.top > 220;
    return {
      width,
      left,
      placeAbove,
      bottomPx: Math.max(12, window.innerHeight - rect.top + 10),
      topPx: Math.min(window.innerHeight - 160, rect.bottom + 10)
    };
  });

  onMount(() => {
    const onScroll = () => {
      if (glossaryTooltip.term) glossaryTooltip.close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && glossaryTooltip.term) {
        glossaryTooltip.close();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!glossaryTooltip.term) return;
      const target = e.target as Node | null;
      if (cardEl && target && cardEl.contains(target)) return;
      if (glossaryTooltip.triggerEl && target && glossaryTooltip.triggerEl.contains(target)) return;
      glossaryTooltip.close();
    };

    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
  });
</script>

{#if glossaryTooltip.term && glossaryTooltip.rect}
  {@const entry = glossaryTooltip.term}
  <div
    bind:this={cardEl}
    role="tooltip"
    style:width="{pos.width}px"
    style:left="{pos.left}px"
    style:top={pos.placeAbove ? undefined : `${pos.topPx}px`}
    style:bottom={pos.placeAbove ? `${pos.bottomPx}px` : undefined}
    onmouseenter={() => glossaryTooltip.cancelClose()}
    onmouseleave={() => glossaryTooltip.scheduleClose()}
    class="fixed z-50 rounded-xl border border-primary/50 bg-[#0d1117]/98 p-3.5 text-left text-[#e6edf3] shadow-2xl backdrop-blur-md"
  >
    <div class="mb-2 flex items-start justify-between gap-2">
      <div>
        <div class="flex items-center gap-1.5 text-sm font-bold text-white">
          <span aria-hidden="true">{entry.emoji}</span>
          <span>{entry.term}</span>
        </div>
        <div class="font-mono text-[10.5px] text-[#79c0ff]">{entry.metaphor}</div>
      </div>
      <Badge variant="outline" class="shrink-0 border-primary/40 font-mono text-[10px] text-[#94a3b8]">
        {entry.category}
      </Badge>
    </div>

    <div class="rounded-lg border border-primary/25 bg-primary/10 px-3 py-2">
      <div class="mb-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7ee787]">
        Like I'm 4 years old
      </div>
      <p class="m-0 text-[12.5px] leading-relaxed text-[#f1f5f9]">{entry.eli4}</p>
    </div>

    <p class="mt-2 mb-0 text-[11.5px] leading-snug text-[#94a3b8]">
      <strong class="text-[#cbd5e1]">In Bazel:</strong> {entry.inBazel}
    </p>
  </div>
{/if}
