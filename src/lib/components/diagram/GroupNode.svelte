<script lang="ts">
  import { Handle, Position, type NodeProps } from '@xyflow/svelte';
  import { activateOnKey } from '#lib/a11y';
  import { TONE_COLOR, TONE_GROUP_FILL } from '#lib/diagrams/tones';
  import type { FlowNode } from '#lib/diagrams/types';
  import { getDiagramSelect } from './context';

  let { id, data, sourcePosition = Position.Right, targetPosition = Position.Left }: NodeProps<FlowNode> = $props();

  const select = getDiagramSelect();

  const color = $derived(data.tone === 'neutral' ? '#64748b' : TONE_COLOR[data.tone]);
  const sublines = $derived(data.sublabel ? data.sublabel.split('\n') : []);
  const accessibleName = $derived([data.label, ...sublines].join(', '));
</script>

{#snippet header()}
  <span class="title" style:color>{data.label}</span>
  {#each sublines as line, i (i)}
    <span class="sublabel">{line}</span>
  {/each}
{/snippet}

<Handle type="target" position={targetPosition} isConnectable={false} class="diagram-handle" aria-hidden="true" />
{#if data.selectable}
  <div
    class="group-panel selectable nokey"
    class:selected={data.selected}
    style:--tone={color}
    style:background={TONE_GROUP_FILL[data.tone]}
    role="button"
    tabindex="0"
    aria-label={accessibleName}
    aria-pressed={data.selected}
    onkeydown={activateOnKey(() => select(id))}
  >
    {@render header()}
  </div>
{:else}
  <div class="group-panel boundary" style:--tone={color} style:background={TONE_GROUP_FILL[data.tone]}>
    {@render header()}
  </div>
{/if}
<Handle type="source" position={sourcePosition} isConnectable={false} class="diagram-handle" aria-hidden="true" />

<style>
  .group-panel {
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 7px 12px;
    border-radius: 8px;
    border: 2px solid color-mix(in srgb, var(--tone) 45%, #2a313c);
    text-align: left;
    line-height: 1.25;
  }
  .boundary {
    border: 1.5px dashed #334155;
  }
  .selectable {
    cursor: pointer;
  }
  .selectable:hover {
    border-color: color-mix(in srgb, var(--tone) 75%, #2a313c);
  }
  .selected {
    border: 3px solid var(--tone);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 30%, transparent);
  }
  .selectable:focus {
    outline: none;
  }
  .selectable:focus-visible {
    outline: 2px solid #4c9aff;
    outline-offset: 3px;
  }
  .title {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }
  .sublabel {
    font-size: 10.5px;
    color: #94a3b8;
  }
</style>
