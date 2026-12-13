<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import type { WorkedLesson } from '#lib/data/workedLessons';
  import { syntaxGap } from '#lib/syntaxPractice';
  import type { ChapterPicture as Picture } from '#lib/types/bazel';
  import ChapterPicture from './ChapterPicture.svelte';
  import LessonDiagram from './LessonDiagram.svelte';

  let { lesson, picture }: { lesson: WorkedLesson; picture: Picture } = $props();
  const source = $derived.by(() => {
    if (picture.kind !== 'sequence') return { ...lesson, focus: picture.focus ?? lesson.task.answer };
    if (lesson.readFirst?.diagram.kind !== 'sequence') throw new Error(`Missing runtime example: ${lesson.title}`);
    return { ...lesson.readFirst, focus: picture.focus };
  });
  const lines = $derived(source.code.split('\n'));
  const focus = $derived(syntaxGap(source.code, source.focus).line);
  const maxLines = 6;
  const start = $derived(focus <= maxLines ? 0 : Math.min(focus - 2, lines.length - maxLines));
  const snippet = $derived(lines.slice(start, start + maxLines).join('\n').trimEnd());
</script>

<section aria-label="Chapter in pictures" class="grid min-w-0 items-center gap-3 md:grid-cols-2">
  {#if picture.kind === 'sequence'}
    <div>
      <LessonDiagram diagram={source.diagram} />
      <p class="mt-2 text-sm font-medium">{picture.takeaway}</p>
    </div>
  {:else}
    <ChapterPicture {picture} />
  {/if}
  <div class="min-w-0">
    <CodeBlock filename={`${source.filename}${snippet !== source.code ? ' · excerpt' : ''}`} code={snippet} focusLine={focus - start} wrap copyable={false} />
  </div>
</section>
