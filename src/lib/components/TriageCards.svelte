<script lang="ts">
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import * as Card from '#lib/components/ui/card/index.js';
  import { DIAGNOSTICS } from '#lib/data/whiteboard';
  import { appHref } from '#lib/paths';
</script>

<p class="mb-3 text-sm">Gather evidence before changing the build. If the Bazel IVI binary differs from the old Yocto/Make output, <a class="underline underline-offset-4" href={appHref('/labs/make-parity-hil')}>compare normalized software parity with the separate hardware check</a>.</p>
<div id="triage" class="grid scroll-mt-20 gap-4 lg:grid-cols-2">
  {#each DIAGNOSTICS as d (d.id)}
    <Card.Root>
      <Card.Header>
        <div><Badge variant="outline">{d.area}</Badge></div>
        <Card.Title class="text-base"><GlossaryText text={d.symptom} /></Card.Title>
      </Card.Header>
      <Card.Content class="space-y-2">
        <div class="text-sm text-muted-foreground"><strong>Cause:</strong> <GlossaryText text={d.cause} /></div>
        <CodeBlock filename="triage.sh" code={d.cmd} />
        <div class="text-sm text-green-600 dark:text-green-400"><strong>Fix:</strong> <GlossaryText text={d.fix} /></div>
      </Card.Content>
    </Card.Root>
  {/each}
</div>
