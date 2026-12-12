import { describe, expect, it } from 'vitest';
import labSource from '#lib/components/labs/LabC4Blueprint.svelte?raw';
import { C4_L1, C4_L2, C4_L3, C4_L4 } from './c4';
import { validateSpec } from './layout';
import type { DiagramSpec } from './types';

const SPECS: Record<string, DiagramSpec> = { L1: C4_L1, L2: C4_L2, L3: C4_L3, L4: C4_L4 };


function selectableIds(spec: DiagramSpec): string[] {
  return spec.nodes.filter((n) => n.selectable !== false).map((n) => n.id);
}

function texts(spec: DiagramSpec): string[] {
  return [
    ...spec.nodes.flatMap((n) => [n.label, ...(n.sublabel ?? '').split('\n')]),
    ...spec.edges.map((e) => e.label ?? '')
  ].filter(Boolean);
}

describe('C4 diagram specs', () => {
  it.each(Object.entries(SPECS))('%s passes validateSpec', (_, spec) => {
    expect(validateSpec(spec)).toEqual([]);
  });

  it('every inspector id in the lab is a selectable node in some spec', () => {
    const inspectorIds = [...labSource.matchAll(/^\s+(\w+): \{ id: '(\w+)'/gm)].map((m) => m[2]);
    expect(inspectorIds.length).toBe(18);
    const all = new Set(Object.values(SPECS).flatMap(selectableIds));
    for (const id of inspectorIds) expect(all, id).toContain(id);
  });

  it('each level contains the ids drawn on that level (and its default selection)', () => {
    const levels: Record<string, string[]> = {
      L1: ['dev', 'bazel', 'bcr', 'rbe', 'bes'],
      L2: ['cli', 'jvm', 'sandbox', 'disk', 'rbe', 'bes'],
      L3: ['skyframe', 'bzlmod', 'starlark', 'platforms', 'scheduler', 'query'],
      L4: ['l4_load', 'l4_an', 'l4_ex']
    };
    for (const [level, ids] of Object.entries(levels)) {
      expect(selectableIds(SPECS[level]).sort()).toEqual([...ids].sort());
    }
    const defaults = [...labSource.matchAll(/if \(next === '(L\d)'\) selectedId = '(\w+)'/g)];
    expect(defaults).toHaveLength(4);
    for (const [, level, id] of defaults) expect(selectableIds(SPECS[level])).toContain(id);
  });

  it('keeps every text string from the original drawings', () => {
    const expected: Record<string, string[]> = {
      L1: [
        'CLI / CI', 'Bzlmod HTTPS', 'gRPC REAPI v2', 'BEP Protobuf',
        'Devs & CI/CD', 'build / test / query',
        '[SOFTWARE SYSTEM]', 'Bazel Build System', 'Graph + Sandbox + Cache',
        'BCR & Corp Mirrors', 'Modules & Pinned Toolchains',
        'Remote Cache & RBE', 'Shared AC + CAS + Workers',
        'BES & Observability', 'Telemetry, Flakes, SLSA'
      ],
      L2: [
        'DEVELOPER WORKSTATION / CI RUNNER', 'gRPC',
        'C++ CLI Client', 'Short-lived launcher',
        'DAEMON IN RAM', 'Bazel JVM Server', 'Skyframe + Starlark', '1 per output_base',
        'Sandboxes', '& Persistent Workers',
        'Local SSD', 'bazel-out & --disk_cache',
        'Remote AC / CAS / RBE', 'Shared Team Cluster',
        'Build Event Service', 'BEP Metrics & Logs'
      ],
      L3: [
        'INSIDE BAZEL JVM SERVER',
        'INCREMENTAL DAG CORE', 'Skyframe Engine + Skymeld', 'Dirtying · Early Cutoff · Memoization',
        'Bzlmod & Repo Resolver', 'MVS · Lockfile · Extensions',
        'Starlark Rule Engine', 'Providers · depsets · Macros · Aspects',
        'Platforms & Toolchains', 'Constraints · Transitions · select()',
        'Execution & Spawn Router', 'Combined Cache · BwoB · RBE',
        'Query Engine (query/cquery/aquery)'
      ],
      L4: [
        '1. LOADING PHASE', 'FileStateValue (lstat/hash)', 'PackageValue (BUILD AST)', 'Emits: Target Graph',
        '2. ANALYSIS PHASE', 'BuildConfigurationValue', 'ConfiguredTargetValue', 'Pure metadata -> Lazy Actions',
        '3. EXECUTION PHASE', 'ActionExecutionValue', 'ArtifactValue (SHA-256)', 'Cache Hit / Spawn / Early Cutoff',
        'SKYMELD: Overlaps Analysis & Execution subgraphs concurrently'
      ]
    };
    for (const [level, strings] of Object.entries(expected)) {
      const have = texts(SPECS[level]);
      for (const s of strings) expect(have, `${level}: ${s}`).toContain(s);
    }
  });

  it('keeps every connection from the original drawings', () => {
    const pairs = (spec: DiagramSpec) => spec.edges.map((e) => `${e.source}->${e.target}`).sort();
    expect(pairs(C4_L1)).toEqual(['bazel->bcr', 'bazel->bes', 'bazel->rbe', 'dev->bazel']);
    expect(pairs(C4_L2)).toEqual(['cli->jvm', 'jvm->bes', 'jvm->disk', 'jvm->rbe', 'jvm->sandbox']);
    expect(pairs(C4_L3)).toEqual([
      'bzlmod->skyframe', 'platforms->skyframe', 'query->skyframe', 'scheduler->skyframe', 'starlark->skyframe'
    ]);
    expect(pairs(C4_L4)).toEqual(['l4_an->l4_ex', 'l4_load->l4_an']);
  });
});
