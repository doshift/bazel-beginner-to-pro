import { describe, expect, it } from 'vitest';
import ELK from 'elkjs/lib/elk.bundled.js';
import { layoutDiagram, nodeSize, patchEdgeData, patchNodeData, structureKey, validateSpec } from './layout';
import type { DiagramSpec } from './types';

const elk = new ELK();

const chain: DiagramSpec = {
  id: 'chain',
  title: 'Chain',
  direction: 'RIGHT',
  nodes: [
    { id: 'a', label: 'Alpha' },
    { id: 'b', label: 'Beta', sublabel: 'second', tone: 'accent' },
    { id: 'c', label: 'Gamma' }
  ],
  edges: [
    { id: 'a-b', source: 'a', target: 'b', label: 'calls' },
    { id: 'b-c', source: 'b', target: 'c', tone: 'good', dashed: true }
  ]
};

const grouped: DiagramSpec = {
  id: 'grouped',
  title: 'Grouped',
  direction: 'RIGHT',
  nodes: [
    { id: 'outside', label: 'Outside' },
    { id: 'box', label: 'GROUP BOX', selectable: false },
    { id: 'in1', label: 'Inner one', parent: 'box' },
    { id: 'in2', label: 'Inner two', sublabel: 'with sub', parent: 'box' }
  ],
  edges: [
    { id: 'o-1', source: 'outside', target: 'in1' },
    { id: '1-2', source: 'in1', target: 'in2', animated: true }
  ]
};

describe('validateSpec', () => {
  it('accepts a valid spec', () => {
    expect(validateSpec(chain)).toEqual([]);
    expect(validateSpec(grouped)).toEqual([]);
  });
  it('reports duplicate node and edge ids', () => {
    const errs = validateSpec({
      ...chain,
      nodes: [...chain.nodes, { id: 'a', label: 'dup' }],
      edges: [...chain.edges, { id: 'a-b', source: 'a', target: 'c' }]
    });
    expect(errs.some((e) => e.includes('duplicate node id') && e.includes('a'))).toBe(true);
    expect(errs.some((e) => e.includes('duplicate edge id') && e.includes('a-b'))).toBe(true);
  });
  it('reports a dangling edge', () => {
    const errs = validateSpec({ ...chain, edges: [{ id: 'x', source: 'a', target: 'nope' }] });
    expect(errs.some((e) => e.includes('nope'))).toBe(true);
  });
  it('reports a missing parent', () => {
    const errs = validateSpec({ ...chain, nodes: [...chain.nodes, { id: 'd', label: 'D', parent: 'ghost' }] });
    expect(errs.some((e) => e.includes('ghost'))).toBe(true);
  });
  it('reports a parent cycle', () => {
    const errs = validateSpec({
      ...chain,
      nodes: [
        { id: 'p', label: 'P', parent: 'q' },
        { id: 'q', label: 'Q', parent: 'p' }
      ],
      edges: []
    });
    expect(errs.some((e) => e.includes('cycle'))).toBe(true);
  });
});

describe('structureKey', () => {
  it('is unchanged when only tone, sublabel or label change', () => {
    const recoloured: DiagramSpec = {
      ...chain,
      nodes: chain.nodes.map((n) => ({ ...n, tone: 'bad' as const, sublabel: 'changed', label: n.label + '!' })),
      edges: chain.edges.map((e) => ({ ...e, tone: 'warn' as const, label: 'other' }))
    };
    expect(structureKey(recoloured)).toBe(structureKey(chain));
  });
  it('changes when an edge is added', () => {
    const more = { ...chain, edges: [...chain.edges, { id: 'a-c', source: 'a', target: 'c' }] };
    expect(structureKey(more)).not.toBe(structureKey(chain));
  });
  it('changes when a parent or explicit size changes', () => {
    expect(structureKey({ ...grouped, nodes: grouped.nodes.map((n) => ({ ...n, parent: undefined })) })).not.toBe(
      structureKey(grouped)
    );
    expect(structureKey({ ...chain, nodes: chain.nodes.map((n) => ({ ...n, width: 300 })) })).not.toBe(
      structureKey(chain)
    );
  });
});

describe('nodeSize', () => {
  it('uses explicit size when given', () => {
    expect(nodeSize({ id: 'x', label: 'X', width: 210, height: 90 })).toEqual({ width: 210, height: 90 });
  });
  it('has a 150px minimum width and 44px height without sublabel', () => {
    expect(nodeSize({ id: 'x', label: 'X' })).toEqual({ width: 150, height: 44 });
  });
  it('grows with the longest line and is 64px tall with a sublabel', () => {
    const label = 'A'.repeat(30);
    expect(nodeSize({ id: 'x', label: 'short', sublabel: label })).toEqual({ width: 7.5 * 30 + 32, height: 64 });
  });
});

describe('layoutDiagram (real elkjs)', () => {
  it('lays a RIGHT chain out with strictly increasing x', async () => {
    const { nodes, edges } = await layoutDiagram(chain, elk);
    expect(nodes).toHaveLength(3);
    const x = ['a', 'b', 'c'].map((id) => nodes.find((n) => n.id === id)!.position.x);
    expect(x[0]).toBeLessThan(x[1]);
    expect(x[1]).toBeLessThan(x[2]);
    expect(nodes.every((n) => n.type === 'diagram')).toBe(true);
    expect(nodes.find((n) => n.id === 'b')!.data).toMatchObject({ label: 'Beta', sublabel: 'second', tone: 'accent' });
    expect(edges).toHaveLength(2);
    expect(edges.find((e) => e.id === 'a-b')!.label).toBe('calls');
    expect(edges.find((e) => e.id === 'b-c')!.style).toContain('stroke-dasharray');
  });

  it('keeps children inside their group, relative to it, and lists the group first', async () => {
    const { nodes, edges } = await layoutDiagram(grouped, elk);
    expect(nodes).toHaveLength(4);
    expect(edges).toHaveLength(2);
    const ids = nodes.map((n) => n.id);
    const box = nodes.find((n) => n.id === 'box')!;
    expect(box.type).toBe('group');
    expect(box.data.selectable).toBe(false);
    for (const childId of ['in1', 'in2']) {
      const child = nodes.find((n) => n.id === childId)!;
      expect(child.parentId).toBe('box');
      expect(ids.indexOf('box')).toBeLessThan(ids.indexOf(childId));
      expect(child.position.x).toBeGreaterThanOrEqual(0);
      expect(child.position.y).toBeGreaterThanOrEqual(0);
      expect(child.position.x + child.width!).toBeLessThanOrEqual(box.width!);
      expect(child.position.y + child.height!).toBeLessThanOrEqual(box.height!);
    }
    expect(edges.find((e) => e.id === '1-2')!.animated).toBe(true);
  });
});

describe('patchNodeData', () => {
  it('updates data and selection without moving nodes, keeping unchanged nodes identical', async () => {
    const { nodes } = await layoutDiagram(chain, elk);
    const recoloured: DiagramSpec = {
      ...chain,
      nodes: chain.nodes.map((n) => (n.id === 'a' ? { ...n, tone: 'bad' as const, sublabel: 'hot' } : n))
    };
    const patched = patchNodeData(nodes, recoloured, null);
    const a = patched.find((n) => n.id === 'a')!;
    expect(a.data).toMatchObject({ tone: 'bad', sublabel: 'hot', selected: false });
    expect(a.position).toEqual(nodes.find((n) => n.id === 'a')!.position);
    expect(patched.find((n) => n.id === 'c')).toBe(nodes.find((n) => n.id === 'c'));
    const selected = patchNodeData(patched, recoloured, 'c');
    expect(selected.find((n) => n.id === 'c')!.data.selected).toBe(true);
    expect(selected.find((n) => n.id === 'a')).toBe(a);
  });
});

describe('edge routes', () => {
  it('carries ELK routes in absolute coordinates, ending at the target node', async () => {
    const { nodes, edges } = await layoutDiagram(grouped, elk);
    const abs = (id: string) => {
      const n = nodes.find((x) => x.id === id)!;
      const p = n.parentId ? nodes.find((x) => x.id === n.parentId)!.position : { x: 0, y: 0 };
      return { x: n.position.x + p.x, y: n.position.y + p.y, w: n.width!, h: n.height! };
    };
    for (const e of edges) {
      const pts = e.data!.points;
      expect(pts.length).toBeGreaterThanOrEqual(2);
      const t = abs(e.target);
      const end = pts[pts.length - 1];
      expect(end.x).toBeGreaterThanOrEqual(t.x - 1);
      expect(end.x).toBeLessThanOrEqual(t.x + t.w + 1);
      expect(end.y).toBeGreaterThanOrEqual(t.y - 1);
      expect(end.y).toBeLessThanOrEqual(t.y + t.h + 1);
    }
  });
  it('gives labelled edges a label position', async () => {
    const { edges } = await layoutDiagram(chain, elk);
    const ab = edges.find((e) => e.id === 'a-b')!;
    expect(typeof ab.data!.labelX).toBe('number');
    expect(typeof ab.data!.labelY).toBe('number');
  });
  it('patchEdgeData restyles edges but keeps their routes', async () => {
    const { edges } = await layoutDiagram(chain, elk);
    const restyled = patchEdgeData(edges, {
      ...chain,
      edges: chain.edges.map((e) => ({ ...e, tone: 'bad' as const }))
    });
    expect(restyled.map((e) => e.data)).toEqual(edges.map((e) => e.data));
    expect(restyled[0].style).toContain('#f85149');
  });
});
