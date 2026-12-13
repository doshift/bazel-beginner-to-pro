<script lang="ts">
  import { goto } from '$app/navigation';
  import * as Command from '#lib/components/ui/command/index.js';
  import { searchUi } from '#lib/stores/search.svelte';
  import { buildSearchIndex, filterSearch, type SearchItem } from '#lib/search';
  import { appHref } from '#lib/paths';

  const ORDER: SearchItem['type'][] = ['Page', 'Topic', 'Lab', 'Video', 'Pattern', 'Drill', 'Triage'];
  const GROUP_LABEL: Record<SearchItem['type'], string> = {
    Page: 'Pages',
    Topic: 'Topics',
    Lab: 'Labs',
    Video: 'Videos',
    Pattern: 'Patterns',
    Drill: 'Drills',
    Triage: 'Triage'
  };

  const index = buildSearchIndex();
  let query = $state('');

  const groups = $derived.by(() => {
    const hits = filterSearch(index, query);
    return ORDER.map((type) => ({ type, items: hits.filter((i) => i.type === type) })).filter(
      (g) => g.items.length > 0
    );
  });

  // Reset the query each time the dialog closes.
  $effect(() => {
    if (!searchUi.open) query = '';
  });

  function onkeydown(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchUi.open = !searchUi.open;
    }
  }

  function select(item: SearchItem) {
    searchUi.open = false;
    void goto(appHref(item.href));
  }
</script>

<svelte:window {onkeydown} />

<!-- Filtering is done by filterSearch (title + subtitle), so the built-in filter is off. -->
<Command.Dialog
  bind:open={searchUi.open}
  shouldFilter={false}
  title="Search"
  description="Search topics, labs, videos, patterns, drills and triage playbooks."
>
  <Command.Input bind:value={query} placeholder="Search topics, labs, videos, patterns…" />
  <Command.List>
    <Command.Empty>No results found.</Command.Empty>
    {#each groups as group (group.type)}
      <Command.Group heading={GROUP_LABEL[group.type]}>
        {#each group.items as item, i (item.type + item.href + i)}
          <Command.Item value={`${item.type}-${item.href}-${i}`} onSelect={() => select(item)}>
            <div class="flex min-w-0 flex-col">
              <span class="truncate">{item.title}</span>
              <span class="text-muted-foreground truncate text-xs">{item.subtitle}</span>
            </div>
          </Command.Item>
        {/each}
      </Command.Group>
    {/each}
  </Command.List>
</Command.Dialog>
