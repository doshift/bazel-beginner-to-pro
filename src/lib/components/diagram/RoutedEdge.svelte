<script lang="ts">
  import { BaseEdge, getSmoothStepPath, type EdgeProps } from '@xyflow/svelte';
  import { roundedPath } from '#lib/diagrams/path';
  import type { FlowEdge } from '#lib/diagrams/types';

  // Draws the route ELK computed (absolute points); falls back to a smooth-step path without one.
  let {
    id,
    data,
    label,
    labelStyle,
    style,
    markerEnd,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition
  }: EdgeProps<FlowEdge> = $props();

  const geometry = $derived.by(() => {
    const points = data?.points ?? [];
    if (points.length >= 2) {
      const mid = points[Math.floor((points.length - 1) / 2)];
      const midNext = points[Math.floor((points.length - 1) / 2) + 1];
      return {
        path: roundedPath(points),
        labelX: data?.labelX ?? (mid.x + midNext.x) / 2,
        labelY: data?.labelY ?? (mid.y + midNext.y) / 2
      };
    }
    const [path, labelX, labelY] = getSmoothStepPath({
      sourceX,
      sourceY,
      targetX,
      targetY,
      sourcePosition,
      targetPosition
    });
    return { path, labelX, labelY };
  });
</script>

<BaseEdge
  {id}
  path={geometry.path}
  labelX={geometry.labelX}
  labelY={geometry.labelY}
  {label}
  {labelStyle}
  {style}
  {markerEnd}
  interactionWidth={0}
/>
