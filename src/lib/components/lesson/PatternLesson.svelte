<script lang="ts">
  import type { PatternEntry } from '#lib/types/bazel';
  import CodeBlock from '../CodeBlock.svelte';
  import GlossaryText from '../GlossaryText.svelte';
  import PatternVisualDiff from '../PatternVisualDiff.svelte';
  import SyntaxPractice from '../SyntaxPractice.svelte';

  let { pattern }: { pattern: PatternEntry } = $props();
</script>

{#key pattern.id}
  <div class="@container min-w-0" data-pattern-lesson={pattern.id}>
    <div class="grid items-start gap-4 @2xl:grid-cols-2">
      <section class="min-w-0 rounded-lg border p-3" aria-label="Before: anti-pattern">
        <p class="text-xs font-semibold uppercase text-muted-foreground">Before · Anti-pattern</p>
        <h3 class="mb-2 font-semibold">{pattern.antiPattern.title}</h3>
        <PatternVisualDiff kind={pattern.diagramKind} side="anti" description={pattern.antiPattern.redFlags[0]} />
        <CodeBlock filename={pattern.antiPattern.filename} code={pattern.antiPattern.code} variant="bad" wrap />
        <ul class="list-disc pl-5 text-sm text-muted-foreground">
          {#each pattern.antiPattern.redFlags as flag (flag)}<li><GlossaryText text={flag} /></li>{/each}
        </ul>
      </section>
      <section class="min-w-0 rounded-lg border p-3" aria-label="After: good pattern">
        <p class="text-xs font-semibold uppercase text-muted-foreground">After · Good pattern</p>
        <h3 class="mb-2 font-semibold">{pattern.goodPattern.title}</h3>
        <PatternVisualDiff kind={pattern.diagramKind} side="good" description={pattern.practice.explanation} />
        <SyntaxPractice filename={pattern.goodPattern.filename} code={pattern.goodPattern.code} task={pattern.practice} variant="good" />
        <ul class="mt-2 list-disc pl-5 text-sm text-muted-foreground">
          {#each pattern.goodPattern.wins as win (win)}<li><GlossaryText text={win} /></li>{/each}
        </ul>
      </section>
    </div>
  </div>
{/key}
