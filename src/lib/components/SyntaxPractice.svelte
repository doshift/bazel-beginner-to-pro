<script lang="ts">
  import { tick } from 'svelte';
  import { matchesSyntax, syntaxGap } from '#lib/syntaxPractice';
  import type { SyntaxTask } from '#lib/types/bazel';
  import CodeBlock from './CodeBlock.svelte';
  import GlossaryText from './GlossaryText.svelte';
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';

  let { filename, code, task, variant = 'neutral', readOnly = false }: {
    filename: string; code: string; task: SyntaxTask; variant?: 'neutral' | 'good'; readOnly?: boolean;
  } = $props();

  const id = $props.id();
  const gap = $derived(syntaxGap(code, task.answer));
  let mode = $state<'read' | 'write' | 'correct' | 'revealed'>('read');
  const writing = $derived(!readOnly && mode === 'write');
  let answer = $state('');
  let incorrect = $state(false);
  let input = $state<HTMLInputElement | null>(null);

  async function practice() {
    answer = '';
    incorrect = false;
    mode = 'write';
    await tick();
    input?.focus();
  }

  function check(event: SubmitEvent) {
    event.preventDefault();
    incorrect = !matchesSyntax(answer, task.answer, filename);
    if (!incorrect) mode = 'correct';
  }
</script>

<div class="min-w-0">
  <CodeBlock {filename} code={writing ? gap.masked : code} {variant} focusLine={gap.line} copyable={!readOnly && !writing} wrap />
  {#if !writing}
    <p class="mb-2 text-sm"><strong>Read line {gap.line}:</strong> <GlossaryText text={task.explanation} {readOnly} /></p>
  {/if}
  {#if writing}
    <form onsubmit={check} class="flex flex-col gap-2">
      <label for={id} class="text-sm font-medium"><GlossaryText text={task.prompt} /></label>
      <Input {id} bind:ref={input} bind:value={answer} oninput={() => (incorrect = false)}
        autocomplete="off" autocapitalize="off" spellcheck={false} aria-invalid={incorrect}
        aria-describedby="{id}-feedback" class="font-mono" />
      <div class="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={!answer.trim()}>Check syntax</Button>
        <Button type="button" size="sm" variant="outline" onclick={() => (mode = 'revealed')}>Show solution</Button>
      </div>
    </form>
  {:else if !readOnly}
    <Button type="button" size="sm" variant="outline" onclick={practice}>
      {mode === 'read' ? 'Write the missing syntax' : 'Try again'}
    </Button>
  {/if}
  {#if !readOnly}
    <p id="{id}-feedback" role="status" class="mt-1 text-sm">
      {#if writing && incorrect}Not yet. Replace only the blank on line {gap.line}; check the spelling, label and punctuation.
      {:else if mode === 'correct'}Correct. Compare your answer with line {gap.line} in the complete example.
      {:else if mode === 'revealed'}Solution: <code>{task.answer}</code>. The complete example is shown above.{/if}
    </p>
  {/if}
</div>
