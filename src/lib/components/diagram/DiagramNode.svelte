<script lang="ts">
  import { Handle, Position, type NodeProps } from '@xyflow/svelte';
  import { activateOnKey } from '#lib/a11y';
  import { TONE_COLOR, TONE_FILL } from '#lib/diagrams/tones';
  import type { FlowNode } from '#lib/diagrams/types';
  import { getDiagramSelect } from './context';

  let { id, data, sourcePosition = Position.Right, targetPosition = Position.Left }: NodeProps<FlowNode> = $props();

  const select = getDiagramSelect();

  const color = $derived(TONE_COLOR[data.tone]);
  const sublines = $derived(data.sublabel ? data.sublabel.split('\n') : []);
  const accessibleName = $derived([data.label, ...sublines].join(', '));
</script>

{#snippet body()}
  <span class="label" style:color={data.tone === 'neutral' ? '#e8ecf3' : color}>{data.label}</span>
  {#each sublines as line, i (i)}
    <span class="sublabel">{line}</span>
  {/each}
{/snippet}

<Handle type="target" position={targetPosition} isConnectable={false} class="diagram-handle" aria-hidden="true" />
{#if data.selectable}
  <div
    class="diagram-node selectable nokey"
    class:selected={data.selected}
    style:--tone={color}
    style:background={TONE_FILL[data.tone]}
    role="button"
    tabindex="0"
    aria-label={accessibleName}
    aria-pressed={data.selected}
    onkeydown={activateOnKey(() => select(id))}
  >
    {@render body()}
  </div>
{:else}
  <div class="diagram-node" style:--tone={color} style:background={TONE_FILL[data.tone]}>
    {@render body()}
  </div>
{/if}
<Handle type="source" position={sourcePosition} isConnectable={false} class="diagram-handle" aria-hidden="true" />

<style>
  .diagram-node {
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 6px 10px;
    border-radius: 6px;
    border: 2px solid color-mix(in srgb, var(--tone) 45%, #2a313c);
    text-align: center;
    line-height: 1.25;
    transition: box-shadow 0.15s ease, border-color 0.15s ease;
  }
  .selectable {
    cursor: pointer;
  }
  .selectable:hover {
    border-color: color-mix(in srgb, var(--tone) 75%, #2a313c);
  }
  .selected {
    border: 3px solid var(--tone);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--tone) 35%, transparent);
  }
  .selectable:focus {
    outline: none;
  }
  .selectable:focus-visible {
    outline: 2px solid #4c9aff;
    outline-offset: 3px;
  }
  .label {
    font-size: 12.5px;
    font-weight: 600;
  }
  .sublabel {
    font-size: 10.5px;
    color: #94a3b8;
  }
  :global(.diagram-handle) {
    opacity: 0;
    pointer-events: none;
  }
</style>
