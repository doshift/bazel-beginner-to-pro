<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import * as Card from '#lib/components/ui/card/index.js';
  import { DIAGNOSTICS } from '#lib/data/whiteboard';
</script>

<div id="triage" class="grid scroll-mt-20 gap-4 lg:grid-cols-2">
  {#each DIAGNOSTICS as d (d.id)}
    <Card.Root>
      <Card.Header>
        <div><Badge variant="outline">{d.area}</Badge></div>
        <Card.Title class="text-base">{d.symptom}</Card.Title>
      </Card.Header>
      <Card.Content class="space-y-2">
        <div class="text-sm text-muted-foreground"><strong>Cause:</strong> {d.cause}</div>
        <CodeBlock filename="triage.sh" code={d.cmd} />
        <div class="text-sm text-green-600 dark:text-green-400"><strong>Fix:</strong> {d.fix}</div>
      </Card.Content>
    </Card.Root>
  {/each}
</div>
