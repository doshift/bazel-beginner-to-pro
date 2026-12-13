<script lang="ts">
  import SearchIcon from '@lucide/svelte/icons/search';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Separator } from '#lib/components/ui/separator/index.js';
  import { SidebarTrigger } from '#lib/components/ui/sidebar/index.js';
  import { appHref } from '#lib/paths';
  import { searchUi } from '#lib/stores/search.svelte';
  import RolePicker from './RolePicker.svelte';
  import ThemeToggle from './ThemeToggle.svelte';
</script>

<header
  class="bg-background/95 sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur"
>
  <SidebarTrigger aria-label="Toggle navigation" />
  <Separator orientation="vertical" class="mx-1 h-5" />
  <a href={appHref('/')} class="hidden font-semibold tracking-tight sm:inline">Bazel Mastery</a>
  <div class="ml-auto flex min-w-0 items-center gap-2">
    <Button
      variant="outline"
      size="sm"
      class="text-muted-foreground gap-2"
      aria-label="Search"
      onclick={() => (searchUi.open = true)}
    >
      <SearchIcon class="size-4" />
      <span class="hidden sm:inline">Search</span>
      <kbd class="bg-muted hidden sm:inline rounded px-1.5 font-mono text-xs">⌘K</kbd>
    </Button>
    <RolePicker />
    <ThemeToggle />
  </div>
</header>
