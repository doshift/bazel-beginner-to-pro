<script lang="ts">
  import DrillRunner from '#lib/components/DrillRunner.svelte';
  import { Button } from '#lib/components/ui/button/index.js';
  import { WHITEBOARD_DRILLS } from '#lib/data/whiteboard';

  let selectedId = $state(WHITEBOARD_DRILLS[0].id);

  const activeDrill = $derived(
    WHITEBOARD_DRILLS.find((d) => d.id === selectedId) ?? WHITEBOARD_DRILLS[0]
  );
</script>

<div class="space-y-5">
  <div class="flex flex-wrap gap-2">
    {#each WHITEBOARD_DRILLS as d (d.id)}
      <Button
        type="button"
        size="sm"
        variant={d.id === activeDrill.id ? 'default' : 'outline'}
        onclick={() => (selectedId = d.id)}
      >
        Drill {d.order} · {d.title}
      </Button>
    {/each}
  </div>

  <DrillRunner drill={activeDrill} />
</div>
