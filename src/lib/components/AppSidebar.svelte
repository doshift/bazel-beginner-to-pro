<script lang="ts">
  import { page } from '$app/state';
  import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
  import * as Collapsible from '#lib/components/ui/collapsible/index.js';
  import * as Sidebar from '#lib/components/ui/sidebar/index.js';
  import { LABS } from '#lib/data/labs';
  import { LEVELS } from '#lib/data/levels';
  import { PATTERNS } from '#lib/data/patterns';
  import { WHITEBOARD_DRILLS } from '#lib/data/whiteboard';
  import { levelProgress, topicsForLevel } from '#lib/navigation';
  import { appHref, stripBase } from '#lib/paths';
  import { mounted } from '#lib/stores/mounted.svelte';
  import { progress } from '#lib/stores/progress.svelte';
  import { ANIMATION_VIDEOS } from '#lib/utils/animationEngine';

  const sidebar = Sidebar.useSidebar();

  const links = [
    { href: '/labs', label: 'Labs', count: LABS.length },
    { href: '/videos', label: 'Videos', count: ANIMATION_VIDEOS.length },
    { href: '/patterns', label: 'Patterns', count: PATTERNS.length },
    { href: '/drills', label: 'Drills', count: WHITEBOARD_DRILLS.length },
    { href: '/toolkit', label: 'Toolkit' },
    { href: '/hands-on', label: 'Hands-on' },
  ];

  const levels = LEVELS.map((l) => ({ ...l, topics: topicsForLevel(l.id) }));
  const currentPath = $derived(stripBase(page.url.pathname));
  const currentTopicId = $derived(
    currentPath.startsWith('/learn/') ? currentPath.split('/')[2] : undefined,
  );

  // Groups the user toggled explicitly; otherwise open iff they contain the current route.
  let manual = $state<Record<number, boolean>>({});
  const isOpen = (levelId: number, containsCurrent: boolean) => manual[levelId] ?? containsCurrent;

  const closeMobile = () => sidebar.setOpenMobile(false);
</script>

<Sidebar.Sidebar>
  <Sidebar.Header>
    <a href={appHref('/')} class="px-2 py-1 text-sm font-semibold" onclick={closeMobile}>Learning path</a>
  </Sidebar.Header>
  <Sidebar.Content>
    {#each levels as level (level.id)}
      {@const prog = levelProgress(level.id, mounted.value ? progress.done : [])}
      {@const containsCurrent = level.topics.some((t) => t.id === currentTopicId)}
      <Collapsible.Root
        open={isOpen(level.id, containsCurrent)}
        onOpenChange={(v) => (manual[level.id] = v)}
        class="group/collapsible"
      >
        <Sidebar.Group>
          <Sidebar.GroupLabel>
            {#snippet child({ props })}
              <Collapsible.Trigger {...props}>
                <span class="flex-1 text-left">{level.name}</span>
                <span class="text-muted-foreground mr-1 tabular-nums">{prog.done}/{prog.total}</span>
                <ChevronRightIcon
                  class="size-4 transition-transform group-data-[state=open]/collapsible:rotate-90"
                />
              </Collapsible.Trigger>
            {/snippet}
          </Sidebar.GroupLabel>
          <Collapsible.Content>
            <Sidebar.GroupContent>
              <Sidebar.Menu>
                {#each level.topics as topic (topic.id)}
                  {@const current = topic.id === currentTopicId}
                  {@const done = mounted.value && progress.isDone(topic.id)}
                  <Sidebar.MenuItem>
                    <Sidebar.MenuButton isActive={current}>
                      {#snippet child({ props })}
                        <a
                          href={appHref(`/learn/${topic.id}`)}
                          {...props}
                          aria-current={current ? 'page' : undefined}
                          onclick={closeMobile}
                        >
                          <span class="w-3 shrink-0 text-xs" aria-hidden="true">
                            {current ? '●' : done ? '✓' : ''}
                          </span>
                          <span>{topic.title}</span>
                          {#if done}<span class="sr-only">(completed)</span>{/if}
                        </a>
                      {/snippet}
                    </Sidebar.MenuButton>
                  </Sidebar.MenuItem>
                {/each}
              </Sidebar.Menu>
            </Sidebar.GroupContent>
          </Collapsible.Content>
        </Sidebar.Group>
      </Collapsible.Root>
    {/each}

    <Sidebar.Group>
      <Sidebar.GroupLabel>Explore</Sidebar.GroupLabel>
      <Sidebar.GroupContent>
        <Sidebar.Menu>
          {#each links as link (link.href)}
            {@const active = currentPath.startsWith(link.href)}
            <Sidebar.MenuItem>
              <Sidebar.MenuButton isActive={active}>
                {#snippet child({ props })}
                  <a
                    href={appHref(link.href)}
                    {...props}
                    aria-current={active ? 'page' : undefined}
                    onclick={closeMobile}
                  >
                    <span>{link.label}</span>
                  </a>
                {/snippet}
              </Sidebar.MenuButton>
              {#if link.count !== undefined}
                <Sidebar.MenuBadge>{link.count}</Sidebar.MenuBadge>
              {/if}
            </Sidebar.MenuItem>
          {/each}
        </Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>
  </Sidebar.Content>
</Sidebar.Sidebar>
