<script lang="ts">
  import Sensor from '@lucide/svelte/icons/gauge';
  import File from '@lucide/svelte/icons/file-text';
  import Label from '@lucide/svelte/icons/tag';
  import Tool from '@lucide/svelte/icons/wrench';
  import Screen from '@lucide/svelte/icons/monitor';
  import Service from '@lucide/svelte/icons/settings';
  import Archive from '@lucide/svelte/icons/package';
  import Worker from '@lucide/svelte/icons/laptop';
  import Report from '@lucide/svelte/icons/clipboard-list';
  import Cache from '@lucide/svelte/icons/database';
  import Board from '@lucide/svelte/icons/cpu';
  import Check from '@lucide/svelte/icons/circle-check';
  import Hold from '@lucide/svelte/icons/octagon-pause';
  import Code from '@lucide/svelte/icons/file-code';
  import type { ChapterPicture } from '#lib/types/bazel';

  let { picture }: { picture: Exclude<ChapterPicture, { kind: 'sequence' }> } = $props();
  const icons = { sensor: Sensor, file: File, label: Label, tool: Tool, screen: Screen, service: Service,
    archive: Archive, worker: Worker, report: Report, cache: Cache, board: Board, check: Check, hold: Hold, code: Code };
  const marker = $props.id();
  const layouts = {
    flow: { height: 116, points: [[52, 48], [180, 48], [308, 48]], edges: [[0, 1], [1, 2]] },
    fork: { height: 184, points: [[68, 80], [280, 36], [280, 132]], edges: [[0, 1], [0, 2]] },
    join: { height: 184, points: [[80, 36], [80, 132], [292, 80]], edges: [[0, 2], [1, 2]] }
  } as const;
  const layout = $derived(layouts[picture.kind]);
  const description = $derived(layout.edges.map(([a, b], i) =>
    `${picture.nodes[a][1]} → ${picture.arrows[i]} → ${picture.nodes[b][1]}`).join('; '));
</script>

<figure class="min-w-0 rounded-lg border bg-muted/40 p-3">
  <svg viewBox="0 0 360 {layout.height}" role="img" aria-label={description} class="block w-full">
    <defs>
      <marker id={marker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M0 0 8 4 0 8Z" fill="var(--primary)" />
      </marker>
    </defs>
    {#each layout.edges as [a, b], i (i)}
      {@const [x1, y1] = layout.points[a]}
      {@const [x2, y2] = layout.points[b]}
      {@const mid = (x1 + x2) / 2}
      <path d="M{x1+25} {y1} H{mid} V{y2} H{x2-28}" fill="none" stroke="var(--primary)" stroke-width="2" marker-end="url(#{marker})" />
      <text x={picture.kind === 'flow' ? mid : picture.kind === 'fork' ? (mid+x2-25)/2 : (x1+25+mid)/2}
        y={(picture.kind === 'fork' ? y2 : y1)-8} text-anchor="middle" fill="currentColor" font-size="12">{picture.arrows[i]}</text>
    {/each}
    {#each picture.nodes as [symbol, label], i (i)}
      {@const [x, y] = layout.points[i]}
      {@const Icon = icons[symbol]}
      <g transform="translate({x} {y})">
        <circle r="24" fill="var(--card)" stroke="var(--primary)" />
        <Icon x={-15} y={-15} size={30} strokeWidth={1.6} aria-hidden="true" />
        <text y="44" text-anchor="middle" fill="currentColor" font-weight="600" font-size="13">{label}</text>
      </g>
    {/each}
  </svg>
  <figcaption class="border-t pt-2 text-sm font-medium">{picture.takeaway}</figcaption>
</figure>
