<script lang="ts">
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { Button } from '#lib/components/ui/button/index.js';
  import { RadioGroup, RadioGroupItem } from '#lib/components/ui/radio-group/index.js';
  import type { GateQuestion } from '#lib/types/bazel';

  interface Props {
    question: GateQuestion;
    onCorrect: () => void;
  }

  let { question, onCorrect }: Props = $props();

  const uid = $props.id();
  let selected = $state('');
  let checked = $state(false);
  let lastPrompt = $state<string | null>(null);

  // Reset when the question changes (prompt is the change key).
  $effect(() => {
    const prompt = question.prompt;
    if (lastPrompt !== null && prompt !== lastPrompt) {
      selected = '';
      checked = false;
    }
    lastPrompt = prompt;
  });

  const isCorrect = $derived(checked && selected === String(question.correctIndex));

  function check(): void {
    if (selected === '') return;
    checked = true;
    if (selected === String(question.correctIndex)) onCorrect();
  }

  function onChange(v: string): void {
    selected = v;
    checked = false;
  }
</script>

<div class="space-y-3">
  <p id="{uid}-prompt" class="font-medium"><GlossaryText text={question.prompt} /></p>
  <RadioGroup value={selected} onValueChange={onChange} aria-labelledby="{uid}-prompt" class="gap-2">
    {#each question.options as option, i (i)}
      <div class="flex items-center gap-2">
        <RadioGroupItem value={String(i)} id="{uid}-opt-{i}" />
        <label for="{uid}-opt-{i}" class="cursor-pointer text-sm">{option}</label>
      </div>
    {/each}
  </RadioGroup>
  <Button type="button" disabled={selected === ''} onclick={check}>Check answer</Button>
  {#if checked}
    <div role="status" class="rounded-md border p-3 text-sm {isCorrect ? 'border-green-600/50' : 'border-red-600/50'}">
      <p class="font-semibold">{isCorrect ? 'Correct' : 'Not quite'}</p>
      <p class="text-muted-foreground"><GlossaryText text={question.explanation} /></p>
    </div>
  {/if}
</div>
