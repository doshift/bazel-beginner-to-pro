import type { MarkerType, Position } from '@xyflow/svelte';
import { TONE_COLOR } from './tones';
import type {
  DiagramEdge,
  DiagramNode,
  DiagramSpec,
  FlowEdge,
  FlowEdgeData,
  FlowNode,
  FlowNodeData,
  XY
} from './types';

/** Anything with elkjs's `layout` method (an `ELK` instance; injectable for tests). */
export interface ElkLike {
  layout(graph: unknown): Promise<any>;
}

interface ElkResultNode {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  children?: ElkResultNode[];
  edges?: ElkResultEdge[];
}

interface ElkResultEdge {
  id: string;
  sections?: { startPoint: XY; endPoint: XY; bendPoints?: XY[] }[];
  labels?: { x?: number; y?: number; width?: number; height?: number }[];
}

const GROUP_PADDING = '[top=40,left=16,bottom=16,right=16]';

/** Error messages for a malformed spec; empty when valid. */
export function validateSpec(spec: DiagramSpec): string[] {
  const errors: string[] = [];
  const nodeIds = new Set<string>();
  for (const n of spec.nodes) {
    if (nodeIds.has(n.id)) errors.push(`${spec.id}: duplicate node id "${n.id}"`);
    nodeIds.add(n.id);
  }
  const edgeIds = new Set<string>();
  for (const e of spec.edges) {
    if (edgeIds.has(e.id)) errors.push(`${spec.id}: duplicate edge id "${e.id}"`);
    edgeIds.add(e.id);
    if (!nodeIds.has(e.source)) errors.push(`${spec.id}: edge "${e.id}" source "${e.source}" does not exist`);
    if (!nodeIds.has(e.target)) errors.push(`${spec.id}: edge "${e.id}" target "${e.target}" does not exist`);
  }
  const byId = new Map(spec.nodes.map((n) => [n.id, n]));
  for (const n of spec.nodes) {
    if (n.parent === undefined) continue;
    if (!nodeIds.has(n.parent)) {
      errors.push(`${spec.id}: node "${n.id}" parent "${n.parent}" does not exist`);
      continue;
    }
    const seen = new Set<string>([n.id]);
    let cur = byId.get(n.parent);
    while (cur) {
      if (seen.has(cur.id)) {
        errors.push(`${spec.id}: node "${n.id}" is in a parent cycle`);
        break;
      }
      seen.add(cur.id);
      cur = cur.parent === undefined ? undefined : byId.get(cur.parent);
    }
  }
  return errors;
}

/**
 * Identity of everything that affects layout: direction, node ids, parents, explicit sizes and
 * edge endpoints. Label/sublabel text and tones are excluded so changing them never re-lays out.
 */
export function structureKey(spec: DiagramSpec): string {
  return JSON.stringify([
    spec.direction,
    spec.nodes.map((n) => [n.id, n.parent ?? null, n.width ?? null, n.height ?? null, n.pack ?? false]),
    spec.edges.map((e) => [e.id, e.source, e.target])
  ]);
}

/** Explicit size, else width `max(150, 7.5 * longest line + 32)` and height 44 (64 with a sublabel). */
export function nodeSize(node: DiagramNode): { width: number; height: number } {
  const lines = [...node.label.split('\n'), ...(node.sublabel?.split('\n') ?? [])];
  const longest = Math.max(...lines.map((l) => l.length));
  return {
    width: node.width ?? Math.max(150, 7.5 * longest + 32),
    height: node.height ?? (node.sublabel ? 64 : 44)
  };
}

function nodeData(node: DiagramNode, selectedId: string | null): FlowNodeData {
  return {
    label: node.label,
    sublabel: node.sublabel,
    tone: node.tone ?? 'neutral',
    selectable: node.selectable !== false,
    selected: node.id === selectedId
  };
}

/** Estimated box ELK reserves for an edge label (monospace 10.5px). */
function edgeLabelSize(label: string): { width: number; height: number } {
  return { width: Math.ceil(6.5 * label.length + 12), height: 18 };
}

/**
 * Svelte Flow edge for a spec edge: colour from tone, optional dash/animation, arrow at the target.
 * `data` carries the ELK route (absolute points + label position) from `layoutDiagram`.
 */
export function toFlowEdge(edge: DiagramEdge, data?: FlowEdgeData): FlowEdge {
  const color = TONE_COLOR[edge.tone ?? 'neutral'];
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    type: 'diagram',
    label: edge.hideLabel ? undefined : edge.label,
    hidden: edge.hidden ?? false,
    animated: edge.animated ?? false,
    selectable: false,
    focusable: false,
    style: `stroke: ${color}; stroke-width: 1.8;${edge.dashed ? ' stroke-dasharray: 5 4;' : ''}`,
    labelStyle: `color: ${color}; background: rgba(12, 14, 18, 0.88); font-size: 10.5px; padding: 1px 4px; border-radius: 3px;`,
    markerEnd: { type: 'arrowclosed' as MarkerType, color, width: 16, height: 16 },
    class: `diagram-edge tone-${edge.tone ?? 'neutral'}${edge.dashed ? ' dashed' : ''}`,
    data: data ?? { points: [] }
  };
}

/** Lay the spec out with ELK and convert it to Svelte Flow nodes (relative to parents) and edges. */
export async function layoutDiagram(
  spec: DiagramSpec,
  elk: ElkLike
): Promise<{ nodes: FlowNode[]; edges: FlowEdge[] }> {
  const byId = new Map(spec.nodes.map((n) => [n.id, n]));
  const childrenOf = new Map<string | undefined, DiagramNode[]>();
  for (const n of spec.nodes) {
    const list = childrenOf.get(n.parent) ?? [];
    list.push(n);
    childrenOf.set(n.parent, list);
  }

  const baseOptions = {
    'elk.algorithm': 'layered',
    'elk.direction': spec.direction,
    'elk.spacing.nodeNode': '32',
    'elk.layered.spacing.nodeNodeBetweenLayers': '56',
    // Break cycles (retry loops) by reversing the back edge.
    'elk.layered.cycleBreaking.strategy': 'DEPTH_FIRST'
  };

  const toElk = (n: DiagramNode): object => {
    const kids = childrenOf.get(n.id);
    if (!kids?.length) return { id: n.id, ...nodeSize(n) };
    const min = nodeSize({ ...n, sublabel: undefined, height: undefined });
    return {
      id: n.id,
      layoutOptions: {
        ...baseOptions,
        ...(n.pack
          ? {
              'elk.algorithm': 'rectpacking',
              'elk.hierarchyHandling': 'SEPARATE_CHILDREN',
              'elk.aspectRatio': '3',
              'elk.spacing.nodeNode': '16'
            }
          : {}),
        'elk.padding': GROUP_PADDING,
        'elk.nodeSize.constraints': 'MINIMUM_SIZE',
        'elk.nodeSize.minimum': `(${n.width ?? min.width}, ${n.height ?? 80})`
      },
      children: kids.map(toElk)
    };
  };

  const graph = {
    id: '__root__',
    layoutOptions: {
      ...baseOptions,
      'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
      // Keep declaration order (not supported on nested graphs, so root only).
      'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
      'elk.edgeLabels.placement': 'CENTER',
      // Report every edge route in root (absolute) coordinates.
      'elk.json.edgeCoords': 'ROOT'
    },
    children: (childrenOf.get(undefined) ?? []).map(toElk),
    edges: spec.edges.map((e) => ({
      id: e.id,
      sources: [e.source],
      targets: [e.target],
      labels: e.label ? [{ text: e.label, ...edgeLabelSize(e.label) }] : []
    }))
  };

  const result: ElkResultNode = await elk.layout(graph);

  const horizontal = spec.direction === 'RIGHT';
  const sourcePosition = (horizontal ? 'right' : 'bottom') as Position;
  const targetPosition = (horizontal ? 'left' : 'top') as Position;

  const nodes: FlowNode[] = [];
  const visit = (elkNode: ElkResultNode, parentId: string | undefined) => {
    const sn = byId.get(elkNode.id)!;
    const isGroup = (elkNode.children?.length ?? 0) > 0;
    nodes.push({
      id: elkNode.id,
      type: isGroup ? 'group' : 'diagram',
      position: { x: elkNode.x ?? 0, y: elkNode.y ?? 0 },
      width: elkNode.width,
      height: elkNode.height,
      ...(parentId ? { parentId, extent: 'parent' as const } : {}),
      data: nodeData(sn, null),
      sourcePosition,
      targetPosition,
      draggable: false,
      connectable: false,
      selectable: false,
      focusable: false,
      ariaRole: 'group'
    });
    for (const child of elkNode.children ?? []) visit(child, elkNode.id);
  };
  for (const top of result.children ?? []) visit(top, undefined);

  const routes = new Map((result.edges ?? []).map((e) => [e.id, e]));
  const edges = spec.edges.map((e) => {
    const route = routes.get(e.id);
    const section = route?.sections?.[0];
    const label = route?.labels?.[0];
    const data: FlowEdgeData = {
      points: section ? [section.startPoint, ...(section.bendPoints ?? []), section.endPoint] : [],
      ...(label && label.x !== undefined && label.y !== undefined
        ? { labelX: label.x + (label.width ?? 0) / 2, labelY: label.y + (label.height ?? 0) / 2 }
        : {})
    };
    return toFlowEdge(e, data);
  });

  return { nodes, edges };
}

/**
 * Copy label/sublabel/tone/selectable and the selection flag from `spec` onto laid-out nodes,
 * keeping positions and sizes. Nodes whose data is unchanged are returned as the same object.
 */
export function patchNodeData(nodes: FlowNode[], spec: DiagramSpec, selectedId: string | null): FlowNode[] {
  const byId = new Map(spec.nodes.map((n) => [n.id, n]));
  return nodes.map((fn) => {
    const sn = byId.get(fn.id);
    if (!sn) return fn;
    const next = nodeData(sn, selectedId);
    const cur = fn.data;
    if (
      cur.label === next.label &&
      cur.sublabel === next.sublabel &&
      cur.tone === next.tone &&
      cur.selectable === next.selectable &&
      cur.selected === next.selected
    ) {
      return fn;
    }
    return { ...fn, data: next };
  });
}

/** Re-style edges from `spec` (tone/label/dash/animation) while keeping their laid-out routes. */
export function patchEdgeData(edges: FlowEdge[], spec: DiagramSpec): FlowEdge[] {
  const routes = new Map(edges.map((e) => [e.id, e.data]));
  return spec.edges.map((e) => toFlowEdge(e, routes.get(e.id)));
}
