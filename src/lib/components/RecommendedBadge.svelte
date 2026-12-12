<script lang="ts">
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { mounted } from '#lib/stores/mounted.svelte';
  import { role } from '#lib/stores/role.svelte';
  import type { Role } from '#lib/types/bazel';
  import { ROLE_LABELS } from './roles';

  let { roles }: { roles: Role[] } = $props();
</script>

{#if mounted.value && role.value && roles.includes(role.value)}
  <Badge variant="secondary">Recommended for {ROLE_LABELS[role.value]}</Badge>
{/if}
