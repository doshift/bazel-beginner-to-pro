<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import SyntaxPractice from '#lib/components/SyntaxPractice.svelte';
  import { WORKED_LESSONS } from '#lib/data/workedLessons';
  import type { LessonId } from '#lib/types/bazel';
  import LessonDiagram from './LessonDiagram.svelte';

  let { lessonId, prediction, readOnly = false }: { lessonId: LessonId; prediction?: string; readOnly?: boolean } = $props();
  const lesson = $derived(WORKED_LESSONS[lessonId]);
  const heading = $props.id();
</script>

{#key lessonId}
  <section class="@container flex min-w-0 flex-col gap-3" aria-labelledby={heading} data-worked-lesson={lessonId}>
    <header>
      <p class="text-sm font-semibold text-primary">Worked example</p>
      <h2 id={heading} class="text-xl font-semibold">{lesson.title}</h2>
      <p class="mt-1 max-w-prose"><GlossaryText text={lesson.story} {readOnly} /></p>
    </header>
    {#if lesson.readFirst}
      <div>
        <h3 class="mb-1 text-sm font-semibold">{lesson.readFirst.heading}</h3>
        <div class="grid items-start gap-3 @2xl:grid-cols-2">
          <LessonDiagram diagram={lesson.readFirst.diagram} />
          <div class="min-w-0"><CodeBlock filename={lesson.readFirst.filename} code={lesson.readFirst.code} copyable={!readOnly} wrap /></div>
        </div>
      </div>
    {/if}
    <div>
      <h3 class="mb-1 text-sm font-semibold">{lesson.readFirst?.diagram.kind === 'sequence' ? 'At build time: what does the test target need?' : 'Connect the diagram to the syntax'}</h3>
      {#if lesson.filename !== 'shell' && !lesson.setup}
        <p class="mb-2 text-sm text-muted-foreground">Read the highlighted line in context. This is an excerpt, not a replacement for the whole file.</p>
      {/if}
      <div class="grid items-start gap-3 @2xl:grid-cols-2">
        <LessonDiagram diagram={lesson.diagram} />
        <SyntaxPractice filename={lesson.filename} code={lesson.code} task={lesson.task} {readOnly} />
      </div>
    </div>
    {#snippet localCheck()}
      {#if lesson.setup}
        <p class="mt-2 max-w-prose text-sm"><a class="underline underline-offset-4" href="https://bazel.build/install/bazelisk">Install Bazelisk</a> for the optional local exercise. {lesson.setup.instruction}</p>
        <CodeBlock filename="shell · new practice directory" code={lesson.setup.commands} copyable={!readOnly} wrap />
        <p class="text-sm">Save the complete recipe above as <code>BUILD.bazel</code> in the folder printed by <code>pwd</code>.</p>
      {/if}
      <p class="mt-2 text-sm">{#if lesson.setup}In your new practice folder{:else}From the supplied <code>ivi-ecu-project/</code> directory, with Bazelisk and a local C++ toolchain{/if}, run:</p>
      <CodeBlock filename="shell" code={lesson.command} copyable={!readOnly} wrap />
      <p class="mt-2 max-w-prose text-sm leading-relaxed"><strong>What to look for:</strong> <GlossaryText text={lesson.observe} {readOnly} /></p>
    {/snippet}
    {#if prediction}
      <div class="mt-2 border-l-2 border-primary pl-4">
        <h3 class="font-semibold">Predict, then check</h3>
        <p class="mt-1">{prediction}</p>
        {@render localCheck()}
      </div>
    {:else}
      <details class="rounded-lg border px-3 py-2">
        <summary class="cursor-pointer text-sm font-semibold">Check it locally · what the result proves</summary>
        {@render localCheck()}
      </details>
    {/if}
  </section>
{/key}
