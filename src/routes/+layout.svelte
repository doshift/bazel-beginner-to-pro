<script lang="ts">
  import '../app.css';
  // Temporary: keeps the moved lab components styled until they are restyled.
  import '../styles.css';
  import { ModeWatcher } from 'mode-watcher';
  import { page } from '$app/state';
  import AppSidebar from '#lib/components/AppSidebar.svelte';
  import TopBar from '#lib/components/TopBar.svelte';
  import * as Breadcrumb from '#lib/components/ui/breadcrumb/index.js';
  import * as Sidebar from '#lib/components/ui/sidebar/index.js';
  import { Toaster } from '#lib/components/ui/sonner/index.js';
  import { breadcrumbsFor } from '#lib/breadcrumbs';

  let { children } = $props();

  const crumbs = $derived(breadcrumbsFor(page.url.pathname));
</script>

<ModeWatcher defaultMode="dark" />
<Toaster />

<Sidebar.Provider>
  <AppSidebar />
  <Sidebar.Inset>
    <TopBar />
    <main class="flex-1 px-4 py-6 md:px-8">
      <Breadcrumb.Root class="mx-auto mb-4 max-w-4xl">
        <Breadcrumb.List>
          {#each crumbs as crumb, i (i)}
            {#if i > 0}<Breadcrumb.Separator />{/if}
            <Breadcrumb.Item>
              {#if crumb.href && i < crumbs.length - 1}
                <Breadcrumb.Link href={crumb.href}>{crumb.label}</Breadcrumb.Link>
              {:else}
                <Breadcrumb.Page>{crumb.label}</Breadcrumb.Page>
              {/if}
            </Breadcrumb.Item>
          {/each}
        </Breadcrumb.List>
      </Breadcrumb.Root>
      <!-- Pages needing full width can use a negative-margin wrapper or override max-w-4xl. -->
      <div class="mx-auto max-w-4xl">
        {@render children()}
      </div>
    </main>
  </Sidebar.Inset>
</Sidebar.Provider>
