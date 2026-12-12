<script lang="ts">
  import { PATTERNS } from '../data/patterns';
  import type { PatternCategory } from '../types/bazel';
  import PatternVisualDiff from './PatternVisualDiff.svelte';
  import CodeBlockView from './CodeBlockView.svelte';

  interface Props {
    selectedPatternId: string;
    onSelectPattern: (id: string) => void;
  }

  let { selectedPatternId, onSelectPattern }: Props = $props();
  let catFilter = $state<PatternCategory | 'all'>('all');
  let search = $state('');
  let showCode = $state(true);

  const categories: { id: PatternCategory | 'all'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'structure', label: 'Structure' },
    { id: 'caching', label: 'Caching' },
    { id: 'starlark', label: 'Starlark' },
    { id: 'platforms', label: 'Platforms' },
    { id: 'testing-ci', label: 'Testing' },
    { id: 'migration-ai', label: 'Migration/AI' }
  ];

  const filtered = $derived(
    PATTERNS.filter((p) => {
      const catOk = catFilter === 'all' || p.category === catFilter;
      const q = search.trim().toLowerCase();
      const textOk = !q || p.title.toLowerCase().includes(q) || p.oneLiner.toLowerCase().includes(q);
      return catOk && textOk;
    })
  );

  const active = $derived(PATTERNS.find((p) => p.id === selectedPatternId) ?? PATTERNS[0]);
</script>

<div class="workspace-body">
  <aside class="sidebar">
    <div class="sidebar-header">
      <div class="sidebar-title">Visual Anti-Patterns vs Good ({PATTERNS.length})</div>
      <input class="search-input" type="text" placeholder="Search patterns..." bind:value={search} />
      <div class="filter-row">
        {#each categories as c}
          <button
            type="button"
            class="chip {catFilter === c.id ? 'active' : ''}"
            onclick={() => (catFilter = c.id)}
          >
            {c.label}
          </button>
        {/each}
      </div>
    </div>
    <div class="sidebar-list">
      {#each filtered as p}
        <button
          type="button"
          class="list-item {active.id === p.id ? 'active' : ''}"
          onclick={() => onSelectPattern(p.id)}
        >
          <span class="list-item-title">{p.title}</span>
          <div class="list-item-sub">
            <span class="badge {p.severity === 'critical' ? 'badge-bad' : 'badge-warn'}">{p.severity}</span>
            <span>{p.category}</span>
          </div>
        </button>
      {/each}
    </div>
  </aside>

  <section class="editor-pane">
    <div class="pane-header">
      <div>
        <div style="display:flex; gap:8px;">
          <span class="badge {active.severity === 'critical' ? 'badge-bad' : 'badge-warn'}">{active.severity}</span>
          <span class="badge">{active.category}</span>
        </div>
        <h1>{active.title}</h1>
        <p class="pane-summary">{active.oneLiner}</p>
      </div>
      <button type="button" class="btn" onclick={() => (showCode = !showCode)}>
        {showCode ? 'Hide Code Snippets' : 'Show Minimal Code'}
      </button>
    </div>

    <!-- Visual Diff Diagram FIRST -->
    <PatternVisualDiff kind={active.diagramKind} />

    <div class="two-col">
      <div class="box" style="border-color:var(--bad-border);">
        <div class="box-title" style="color:var(--bad);">✕ {active.antiPattern.title}</div>
        {#if showCode}
          <CodeBlockView variant="bad" filename={active.antiPattern.filename} code={active.antiPattern.code} />
        {/if}
        <ul class="bullet-list">
          {#each active.antiPattern.redFlags as flag}
            <li>{flag}</li>
          {/each}
        </ul>
      </div>

      <div class="box" style="border-color:var(--good-border);">
        <div class="box-title" style="color:var(--good);">✓ {active.goodPattern.title}</div>
        {#if showCode}
          <CodeBlockView variant="good" filename={active.goodPattern.filename} code={active.goodPattern.code} />
        {/if}
        <ul class="bullet-list">
          {#each active.goodPattern.wins as win}
            <li>{win}</li>
          {/each}
        </ul>
      </div>
    </div>

    <CodeBlockView filename="Automated Audit / Detection Command" code={active.auditCmd} />
  </section>
</div>
