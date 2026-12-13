<script lang="ts">
  import type { LessonDrawing } from '#lib/data/workedLessons';

  let { diagram }: { diagram: LessonDrawing } = $props();
  const marker = $props.id();
  const x = (lane: number) => 56 + lane * 132;
</script>

<figure class="min-w-0 rounded-lg border bg-muted/40 p-3">
  {#if diagram.kind === 'sequence'}
    <figcaption class="mb-2 text-sm font-medium">UML sequence · Read from top to bottom</figcaption>
    <svg viewBox="0 0 376 {46 + 39 * diagram.messages.length}" role="img"
      aria-label={diagram.messages.map(([from, to, text]) => `${diagram.actors[from]} to ${diagram.actors[to]}: ${text}`).join('. ')}
      class="w-full text-foreground">
      <defs><marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="currentColor" /></marker></defs>
      {#each diagram.actors as actor, i (actor)}
        <rect x={x(i)-53} y="2" width="106" height="27" rx="4" fill="none" stroke="currentColor" />
        <text x={x(i)} y="20" text-anchor="middle" fill="currentColor" font-size="13">{actor}</text>
        <line x1={x(i)} x2={x(i)} y1="29" y2={40 + diagram.messages.length * 39} stroke="currentColor" stroke-dasharray="3 4" opacity=".55" />
      {/each}
      {#each diagram.messages as [from, to, label], i (i)}
        {@const y = 55 + i * 39}
        <line x1={x(from)} x2={x(to)} y1={y} y2={y} stroke="currentColor" marker-end="url(#{marker})" />
        <text x={(x(from)+x(to))/2} y={y-5} text-anchor="middle" fill="currentColor" font-size="12">{label}</text>
      {/each}
    </svg>
  {:else if diagram.kind === 'dependencies'}
    <figcaption class="mb-2 text-sm font-medium">Dependency diagram · Selected “needs” links, not “runs next”</figcaption>
    <code class="block break-all rounded border bg-card p-2 text-sm font-semibold">{diagram.root}</code>
    <ul class="ml-3 border-l-2 border-primary/50">
      {#each diagram.edges as [target, relation] (target)}
        <li class="relative pl-5 pt-2 before:absolute before:left-0 before:top-5 before:w-4 before:border-t-2 before:border-primary/50">
          <code class="block break-all text-sm font-medium">{target}</code>
          <span class="text-sm text-muted-foreground">{relation}</span>
        </li>
      {/each}
    </ul>
  {:else if diagram.kind === 'deployment'}
    <figcaption class="mb-2 text-sm font-medium">UML deployment · Where does each piece belong?</figcaption>
    <div class="grid gap-3">
      {#each diagram.machines as [machine, artifact, role] (machine)}
        <div class="rounded border bg-card p-3">
          <p class="text-sm font-semibold">{machine}</p>
          <code class="my-1 block break-all border-l-2 border-primary pl-2 text-sm">{artifact}</code>
          <p class="text-sm text-muted-foreground">{role}</p>
        </div>
      {/each}
    </div>
  {:else}
    <figcaption class="mb-2 text-sm font-medium">Process diagram · Follow the work</figcaption>
    <ol>
      {#each diagram.steps as [label, detail], i (label)}
        <li>
          {#if i > 0}<span aria-hidden="true" class="block pl-3 leading-tight text-muted-foreground">↓</span>{/if}
          <div class="rounded border bg-card px-3 py-2">
            <p class="text-sm font-semibold">{i+1}. {label}</p>
            <p class="text-sm text-muted-foreground">{detail}</p>
          </div>
        </li>
      {/each}
    </ol>
  {/if}
</figure>
