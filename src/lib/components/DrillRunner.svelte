<script lang="ts">
  import { untrack } from 'svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import LabRenderer from '#lib/components/LabRenderer.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Checkbox } from '#lib/components/ui/checkbox/index.js';
  import * as Card from '#lib/components/ui/card/index.js';
  import { formatClock } from '#lib/clock';
  import { WHITEBOARD_DRILLS } from '#lib/data/whiteboard';
  import type { WhiteboardDrill } from '#lib/types/bazel';

  let { drill }: { drill: WhiteboardDrill } = $props();

  let secondsLeft = $state(untrack(() => drill.timeMinutes * 60));
  let running = $state(false);
  let revealed = $state(false);
  let status = $state('');
  let checkedItems = $state<Record<string, boolean>>({});

  // Switching drills resets the clock, pause state and reveal. Keyed on drill.id only.
  $effect(() => {
    const id = drill.id;
    void id;
    untrack(() => {
      secondsLeft = drill.timeMinutes * 60;
      running = false;
      revealed = false;
      status = '';
    });
  });

  // The interval exists only while running; the cleanup clears it on pause, reset,
  // drill switch and component destroy.
  $effect(() => {
    if (!running) return;
    const handle = setInterval(() => {
      if (secondsLeft > 0) {
        secondsLeft -= 1;
      } else {
        running = false;
        status = 'Time is up';
      }
    }, 1000);
    return () => clearInterval(handle);
  });

  const formattedTime = $derived(formatClock(secondsLeft));
</script>

<div class="space-y-6">
  <header class="flex flex-wrap items-start justify-between gap-4">
    <div class="space-y-2">
      <Badge variant="secondary">Whiteboard Rehearsal · Drill {drill.order}/{WHITEBOARD_DRILLS.length}</Badge>
      <h1 class="text-3xl font-bold tracking-tight">{drill.title}</h1>
      <p class="max-w-prose text-muted-foreground"><GlossaryText text={drill.prompt} /></p>
    </div>

    <div class="flex items-center gap-2">
      <div
        role="timer"
        aria-label="Time remaining"
        class="font-mono text-3xl font-bold tabular-nums {secondsLeft < 60 ? 'text-destructive' : 'text-primary'}"
      >
        {formattedTime}
      </div>
      <Button type="button" onclick={() => {
          running = !running;
          status = running ? 'Timer started' : 'Timer paused';
        }}
      >{running ? 'Pause' : 'Start 5m'}</Button>
      <Button
        type="button"
        variant="outline"
        onclick={() => {
          running = false;
          secondsLeft = drill.timeMinutes * 60;
          status = 'Timer reset';
        }}
      >
        Reset
      </Button>
      <span class="sr-only" role="status">{status}</span>
    </div>
  </header>

  <div class="grid gap-4 lg:grid-cols-2">
    <Card.Root>
      <Card.Header>
        <Card.Title class="text-green-600 dark:text-green-400">Self-Grade Drawing Checklist</Card.Title>
      </Card.Header>
      <Card.Content class="space-y-3">
        {#each drill.mustDrawChecklist as item, i (i)}
          {@const key = `${drill.id}-${i}`}
          <div class="flex items-start gap-3">
            <Checkbox
              id="check-{key}"
              class="mt-0.5"
              checked={checkedItems[key] ?? false}
              onCheckedChange={(v) => (checkedItems[key] = v === true)}
            />
            <label for="check-{key}" class="cursor-pointer text-sm"><GlossaryText text={item} /></label>
          </div>
        {/each}
      </Card.Content>
    </Card.Root>

    <Card.Root>
      <Card.Header>
        <Card.Title class="text-amber-600 dark:text-amber-400">Tough Panel Follow-Up Probes</Card.Title>
      </Card.Header>
      <Card.Content class="space-y-4">
        {#each drill.principalProbes as probe (probe.question)}
          <div class="space-y-1">
            <div class="text-sm font-semibold">Q: <GlossaryText text={probe.question} /></div>
            {#if revealed}
              <div class="border-l-2 border-green-600 pl-3 text-sm text-muted-foreground"><GlossaryText text={probe.crispAnswer} /></div>
            {:else}
              <div class="text-xs text-muted-foreground italic">
                Speak your answer out loud first, then click "Reveal Blueprint & Answers".
              </div>
            {/if}
          </div>
        {/each}
      </Card.Content>
    </Card.Root>
  </div>

  <div>
    <Button type="button" variant={revealed ? 'secondary' : 'default'} onclick={() => (revealed = !revealed)}>
      {revealed ? 'Hide Visual Blueprint' : 'Reveal Visual Blueprint & Panel Answers'}
    </Button>
  </div>

  {#if revealed}
    <LabRenderer labId={drill.labId} />
  {/if}
</div>
