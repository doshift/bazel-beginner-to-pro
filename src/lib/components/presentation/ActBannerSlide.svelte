<script lang="ts">
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import SlideShell from './SlideShell.svelte';

  type Accent = 'blue' | 'green' | 'amber' | 'purple';

  interface Milestone {
    label: string;
    detail: string;
  }

  interface Props {
    index: number;
    activeIndex: number;
    actNumber: 1 | 2 | 3 | 4;
    title: string;
    docTrack: string;
    storyBeat: string;
    plainEnglish: string;
    accent: Accent;
    milestones: Milestone[];
  }

  let {
    index,
    activeIndex,
    actNumber,
    title,
    docTrack,
    storyBeat,
    plainEnglish,
    accent,
    milestones
  }: Props = $props();

  const ACCENT_HEX: Record<Accent, string> = {
    blue: '#4c9aff',
    green: '#3fb950',
    amber: '#e3b341',
    purple: '#b392f0'
  };

  const BORDER_CLS: Record<Accent, string> = {
    blue: 'border-[#4c9aff]/35 bg-[#4c9aff]/8 text-[#79c0ff]',
    green: 'border-[#3fb950]/35 bg-[#3fb950]/8 text-[#7ee787]',
    amber: 'border-[#e3b341]/35 bg-[#e3b341]/8 text-[#f2cc60]',
    purple: 'border-[#b392f0]/35 bg-[#b392f0]/8 text-[#d2a8ff]'
  };

  const numeral = $derived(`0${actNumber}`);
</script>

<SlideShell {index} {activeIndex} {accent}>
  <div class="relative overflow-hidden rounded-2xl border border-border/50 bg-card/45 p-7 md:p-12">
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full opacity-18 blur-3xl"
      style:background={ACCENT_HEX[accent]}
    ></div>

    <div
      aria-hidden="true"
      class="pointer-events-none absolute right-6 bottom-2 font-mono text-[110px] leading-none font-black opacity-[0.06] select-none md:text-[170px]"
    >
      {numeral}
    </div>

    <div class="relative space-y-6">
      <div class="flex flex-wrap items-center gap-3">
        <span class="rounded-full border px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider {BORDER_CLS[accent]}">
          Act {actNumber} of 4
        </span>
        <span class="rounded-full border border-border bg-background/60 px-3 py-1 font-mono text-xs text-muted-foreground">
          {docTrack}
        </span>
      </div>

      <div class="space-y-3">
        <p class="font-mono text-sm font-medium text-muted-foreground"><GlossaryText text={storyBeat} /></p>
        <h2 class="max-w-4xl text-3xl font-extrabold tracking-tight md:text-5xl">{title}</h2>
      </div>

      <div class="max-w-4xl rounded-xl border border-border/60 bg-background/65 p-4 md:p-5">
        <div class="mb-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          The story so far
        </div>
        <p class="text-base leading-relaxed md:text-lg"><GlossaryText text={plainEnglish} /></p>
      </div>

      <div class="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-4">
        {#each milestones as m, i (m.label)}
          <div class="rounded-xl border border-border/50 bg-background/50 p-4">
            <div class="mb-1 flex items-center gap-2 font-mono text-xs font-semibold" style:color={ACCENT_HEX[accent]}>
              <span>0{i + 1}</span>
              <span>{m.label}</span>
            </div>
            <p class="text-xs leading-relaxed text-muted-foreground"><GlossaryText text={m.detail} /></p>
          </div>
        {/each}
      </div>

      <p class="pt-2 font-mono text-xs text-muted-foreground">↓ Scroll or press Down Arrow to step into Act {actNumber}</p>
    </div>
  </div>
</SlideShell>
