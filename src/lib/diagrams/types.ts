import type { Edge, Node } from '@xyflow/svelte';

/** Colour role of a node or edge; maps to the lab palette in DiagramNode / layout. */
export type Tone = 'neutral' | 'accent' | 'good' | 'bad' | 'warn' | 'purple';

/** A box in a diagram. `label`/`sublabel` may contain `\n` for extra lines. */
export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  tone?: Tone;
  /** Id of a group node this node sits inside. */
  parent?: string;
  width?: number;
  height?: number;
  /**
   * On a group: pack its children into a compact grid instead of layering them. For groups whose
   * children have no connections to each other or to the outside.
   */
  pack?: boolean;
  /** Defaults to true. Non-selectable nodes are decorative (not focusable, no onSelect). */
  selectable?: boolean;
}

export interface DiagramEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  tone?: Tone;
  dashed?: boolean;
  animated?: boolean;
  /** Not drawn (label included) but still laid out, so showing it later needs no re-layout. */
  hidden?: boolean;
  /** Draw the edge without its label; the label's space is still reserved by the layout. */
  hideLabel?: boolean;
}

export interface DiagramSpec {
  id: string;
  title: string;
  direction: 'RIGHT' | 'DOWN';
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

/** What a rendered node component receives as `data`. */
export type FlowNodeData = {
  label: string;
  sublabel?: string;
  tone: Tone;
  selectable: boolean;
  selected: boolean;
};

export type XY = { x: number; y: number };

/** ELK's route for an edge, in absolute flow coordinates. Empty `points` = no route (fallback path). */
export type FlowEdgeData = {
  points: XY[];
  labelX?: number;
  labelY?: number;
};

export type FlowNode = Node<FlowNodeData, 'diagram' | 'group'>;
export type FlowEdge = Edge<FlowEdgeData, 'diagram'>;
