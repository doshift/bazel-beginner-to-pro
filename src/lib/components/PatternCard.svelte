<script lang="ts">
  import { Badge } from '#lib/components/ui/badge/index.js';
  import * as Card from '#lib/components/ui/card/index.js';
  import RecommendedBadge from './RecommendedBadge.svelte';
  import { appHref } from '#lib/paths';
  import type { PatternEntry, PatternSeverity } from '#lib/types/bazel';

  let { pattern }: { pattern: PatternEntry } = $props();

  const severityVariant: Record<PatternSeverity, 'destructive' | 'default' | 'secondary'> = {
    critical: 'destructive',
    high: 'default',
    medium: 'secondary'
  };
</script>

<Card.Root>
  <Card.Header>
    <div class="flex flex-wrap items-center gap-2">
      <Badge variant={severityVariant[pattern.severity]}>{pattern.severity}</Badge>
      <RecommendedBadge roles={pattern.roles} />
    </div>
    <Card.Title>
      <a href={appHref(`/patterns/${pattern.id}`)} class="hover:underline">{pattern.title}</a>
    </Card.Title>
    <Card.Description>{pattern.oneLiner}</Card.Description>
  </Card.Header>
</Card.Root>
