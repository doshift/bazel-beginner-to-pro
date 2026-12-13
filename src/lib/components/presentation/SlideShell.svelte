<script lang="ts">
  import type { Snippet } from 'svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';

  type Accent = 'blue' | 'green' | 'amber' | 'purple';

  interface Props {
    index: number;
    anchor?: string;
    activeIndex: number;
    actTag?: string;
    badge?: string;
    title?: string;
    plainEnglish?: string;
    accent?: Accent;
    deferMount?: boolean;
    children: Snippet;
  }

  let {
    index,
    anchor,
    activeIndex,
    actTag,
    badge,
    title,
    plainEnglish,
    accent = 'blue',
    deferMount = false,
    children
  }: Props = $props();

  const ACCENT_BADGE: Record<Accent, string> = {
    blue: 'border-[#4c9aff]/40 bg-[#4c9aff]/10 text-[#79c0ff]',
    green: 'border-[#3fb950]/40 bg-[#3fb950]/10 text-[#7ee787]',
    amber: 'border-[#e3b341]/40 bg-[#e3b341]/10 text-[#f2cc60]',
    purple: 'border-[#b392f0]/40 bg-[#b392f0]/10 text-[#d2a8ff]'
  };

  let hasEntered = $state(false);

  $effect(() => {
    if (!deferMount || Math.abs(index - activeIndex) <= 2) {
      hasEntered = true;
    }
  });

  const showContent = $derived(!deferMount || hasEntered || Math.abs(index - activeIndex) <= 2);
</script>

<section
  id={anchor}
  data-slide-index={index}
  class="presentation-slide relative flex min-h-dvh w-full flex-col justify-center border-b border-border/25 px-5 py-7 md:px-10 lg:px-14"
>
  <div class="mx-auto flex w-full max-w-[1400px] min-w-0 flex-col gap-4">
    {#if title}
      <header class="flex flex-col gap-1.5 border-b border-border/40 pb-3">
        <div class="flex flex-wrap items-center gap-2">
          {#if actTag}
            <span class="rounded border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wide {ACCENT_BADGE[accent]}">
              {actTag}
            </span>
          {/if}
          {#if badge}
            <Badge variant="outline" class="font-mono text-[11px]">{badge}</Badge>
          {/if}
        </div>
        <h2 class="text-xl font-bold tracking-tight md:text-2xl"><GlossaryText text={title} /></h2>
        {#if plainEnglish}
          <p class="line-clamp-2 max-w-4xl text-sm text-muted-foreground"><GlossaryText text={plainEnglish} /></p>
        {/if}
      </header>
    {/if}

    <div class="min-w-0">
      {#if showContent}
        {@render children()}
      {:else}
        <div class="flex min-h-[540px] items-center justify-center rounded-xl border border-border/30 bg-card/30 font-mono text-xs text-muted-foreground">
          Slide {index + 1} · Scroll near to activate…
        </div>
      {/if}
    </div>
  </div>
</section>
