<script lang="ts">
  import * as Select from '#lib/components/ui/select/index.js';
  import { role } from '#lib/stores/role.svelte';
  import type { Role } from '#lib/types/bazel';
  import { ROLE_LABELS } from './roles';

  const NONE = 'none';

  let selected = $derived(role.value ?? NONE);
  let label = $derived(role.value ? ROLE_LABELS[role.value] : 'No role');
</script>

<Select.Root
  type="single"
  value={selected}
  onValueChange={(v) => role.set(v === NONE ? null : (v as Role))}
>
  <Select.Trigger size="sm" class="w-28 sm:w-36" aria-label="Your role">
    {label}
  </Select.Trigger>
  <Select.Content>
    <Select.Item value={NONE}>None</Select.Item>
    {#each Object.entries(ROLE_LABELS) as [value, text] (value)}
      <Select.Item {value}>{text}</Select.Item>
    {/each}
  </Select.Content>
</Select.Root>
