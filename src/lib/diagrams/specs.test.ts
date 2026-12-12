import { describe, expect, it } from 'vitest';
import { cacheLookupSpec, type CacheLookupState } from './cache';
import { EMBEDDED_BAD_SPEC, EMBEDDED_GOOD_SPEC } from './embedded';
import { validateSpec, structureKey, toFlowEdge } from './layout';
import {
  BASELINE_ARCH,
  BASELINE_OPT,
  BASELINE_PATH,
  BASELINE_SRC,
  computeTree,
  merkleSpec,
  type MerkleView
} from './merkle';
import { PARITY_SPEC, paritySpec } from './parity';
import { pipelineSpec } from './pipeline';
import { dagLayersSpec, earlyCutoffSpec, type SkyNodeState } from './skyframe';
import type { DiagramSpec } from './types';

/** Every node label, sublabel line and edge label in a spec. */
function texts(spec: DiagramSpec): string[] {
  return [
    ...spec.nodes.flatMap((n) => [n.label, ...(n.sublabel ?? '').split('\n')]),
    ...spec.edges.map((e) => e.label ?? '')
  ].filter(Boolean);
}

function expectTexts(spec: DiagramSpec, expected: string[]): void {
  const have = texts(spec);
  for (const s of expected) expect(have, `${spec.id}: ${s}`).toContain(s);
}

function pairs(spec: DiagramSpec): string[] {
  return spec.edges.map((e) => `${e.source}->${e.target}`).sort();
}

function expectStable(specs: DiagramSpec[]): void {
  for (const s of specs) expect(validateSpec(s)).toEqual([]);
  const keys = new Set(specs.map(structureKey));
  expect(keys.size).toBe(1);
}

// ---------- AI gated migration ----------
describe('pipelineSpec', () => {
  const states = [false, true];
  it('is valid and structure-stable across both toggle states', () => {
    expectStable(states.map(pipelineSpec));
  });
  it('keeps every text string and connection', () => {
    const always = [
      '1. GROUND TRUTH', 'AST & Compile DB', 'Extracts real srcs,', 'headers & flags',
      '2. UNTRUSTED PROPOSER', 'AI Coding Agent', 'Drafts BUILD.bazel using', 'Golden Symbolic Macros',
      '3. DETERMINISTIC ORACLE', '✓ buildifier --mode=check', '4. HUMAN MERGE',
      'AUTO-RETRY WITH BAZEL ERROR',
      'MEASURABLE AI QUALITY & ROI TELEMETRY (VP DASHBOARD)',
      'Workflow Completion %', 'PR Acceptance / Edit Ratio', 'Hallucination Rate (Oracle)', 'Median Time Saved'
    ];
    for (const sim of states) expectTexts(pipelineSpec(sim), always);
    expectTexts(pipelineSpec(false), [
      '✓ bazel build (strict DAG)', '✓ bazel test (SIL suite)', '✓ verify_elf_parity.py',
      'Clean PR Ready', 'Zero hallucinated deps'
    ]);
    expectTexts(pipelineSpec(true), [
      '✕ bazel build: INVALID DEP!', '· bazel test (blocked)', '· ELF parity (blocked)',
      'PR BLOCKED', 'Zero noise sent to devs!'
    ]);
    expect(pairs(pipelineSpec(false))).toEqual([
      'agent->oracle', 'ground->agent', 'oracle->agent', 'oracle->merge'
    ]);
  });
  it('shows the retry edge only while simulating a hallucination', () => {
    const retry = (sim: boolean) => pipelineSpec(sim).edges.find((e) => e.id === 'oracle-agent-retry')!;
    expect(retry(false).hidden).toBe(true);
    expect(retry(true).hidden).toBe(false);
    expect(pipelineSpec(true).nodes.find((n) => n.id === 'oracle')!.tone).toBe('bad');
    expect(pipelineSpec(false).nodes.find((n) => n.id === 'oracle')!.tone).toBe('good');
  });
});

// ---------- Cache simulator ----------
type Outcome = 'ws_hit' | 'disk_hit' | 'remote_hit' | 'full_miss' | 'vpn_offline';

/** Same derivation as the lab's `flow`. */
function cacheState(outcome: Outcome, role: 'dev' | 'ci', bwob: boolean): CacheLookupState {
  const ws = outcome === 'ws_hit' ? 'HIT' : 'MISS';
  const disk = outcome === 'ws_hit' ? 'SKIP' : outcome === 'disk_hit' ? 'HIT' : 'MISS';
  const remote =
    outcome === 'ws_hit' || outcome === 'disk_hit'
      ? 'SKIP'
      : outcome === 'remote_hit'
        ? 'HIT'
        : outcome === 'vpn_offline'
          ? 'OFFLINE'
          : 'MISS';
  const rebuild = outcome === 'full_miss' || outcome === 'vpn_offline';
  const writeDisk = rebuild || outcome === 'remote_hit';
  const writeRemote = rebuild && role === 'ci' && outcome !== 'vpn_offline';
  return { role, bwob, ws, disk, remote, rebuild, writeDisk, writeRemote };
}

describe('cacheLookupSpec', () => {
  const outcomes: Outcome[] = ['ws_hit', 'disk_hit', 'remote_hit', 'full_miss', 'vpn_offline'];
  const all = outcomes.flatMap((o) =>
    (['dev', 'ci'] as const).flatMap((r) => [true, false].map((b) => cacheLookupSpec(cacheState(o, r, b))))
  );
  it('is valid and structure-stable across every lab state', () => expectStable(all));
  it('keeps every text string and connection', () => {
    expectTexts(cacheLookupSpec(cacheState('remote_hit', 'dev', true)), [
      'ACTION DIGEST = SHA256(Input Merkle Tree + Command Line + Strict Env Vars + Platform Config)',
      'TIER 1 · LOCAL', 'bazel-out/', 'Wiped by bazel clean',
      'TIER 2 · SSD (R/W)', '--disk_cache', 'AC + CAS · Branch switches',
      'TIER 3 · SHARED gRPC', '--remote_cache', 'BwoB: Top-level only',
      'TIER 4 · COMPUTE', 'Execute Action', 'Sandboxed compile', 'SKIPPED',
      'WRITE-BACK POLICY (DEV):', '✓ Writes outputs to local --disk_cache',
      '✕ Remote upload BLOCKED (--remote_upload_local_results=false)'
    ]);
    expectTexts(cacheLookupSpec(cacheState('full_miss', 'ci', false)), [
      'Downloads all blobs', 'RUNNING', 'WRITE-BACK POLICY (CI):',
      '✓ CI async uploads CAS blobs + AC digest to --remote_cache'
    ]);
    expectTexts(cacheLookupSpec(cacheState('ws_hit', 'ci', true)), [
      '· No local disk write needed', '· No remote upload triggered'
    ]);
    expect(pairs(all[0])).toEqual(['disk->remote', 'remote->compute', 'ws->disk']);
  });
  it('colours tiers by status', () => {
    const tone = (s: DiagramSpec, id: string) => s.nodes.find((n) => n.id === id)!.tone;
    const off = cacheLookupSpec(cacheState('vpn_offline', 'dev', true));
    expect(tone(off, 'ws')).toBe('warn');
    expect(tone(off, 'remote')).toBe('bad');
    expect(tone(off, 'compute')).toBe('warn');
    const hit = cacheLookupSpec(cacheState('ws_hit', 'dev', true));
    expect(tone(hit, 'ws')).toBe('good');
    expect(tone(hit, 'disk')).toBe('neutral');
  });
});

// ---------- Make parity ----------
describe('paritySpec', () => {
  it('both views are valid', () => {
    expect(validateSpec(paritySpec(true))).toEqual([]);
    expect(validateSpec(paritySpec(false))).toEqual([]);
    expect(PARITY_SPEC).toEqual(paritySpec(true));
  });
  it('keeps every text string and connection', () => {
    const common = [
      'PHASE 1 · FOUNDATION', 'Pin Toolchains & Assess', 'Package compilers + score Make repos',
      'PHASE 2 · 2-4 WK SHADOW', 'Dual CI Shadow Parity', 'Make vs Bazel ELF + SIL verification',
      'PHASE 3 · HARD RETIRE', 'Cutover & Delete Make', 'Delete Makefiles within 1 sprint',
      'TESTING BOUNDARY & ISO 26262 PROVENANCE',
      'Inside bazel test', 'Unit + SIL (Cached & RBE)', 'Decoupled HIL Rig', 'Consumes Signed Bundle',
      'BEP + Pinned Toolchain Digests -> SLSA / SBOM',
      'Cryptographic link: Git SHA + Compiler + Flags + SIL/HIL Evidence'
    ];
    expectTexts(paritySpec(true), [
      ...common, '✓ NORMALIZED ELF PARITY CHECK',
      '.text (Machine Code) ==', '.rodata & .data ==', 'Symbol Table + .a2l ==',
      '-ffile-prefix-map + ZERO_AR_DATE',
      'Strips non-deterministic paths/timestamps so CI proves',
      'true functional & safety parity automatically on every PR.'
    ]);
    expectTexts(paritySpec(false), [
      ...common, '✕ RAW SHA-256 CHECK (FALSE FAILURE)',
      'MISMATCH #1: __DATE__ / __TIME__ differs every second',
      'MISMATCH #2: DWARF debug embeds /home/make vs bazel-out/',
      'MISMATCH #3: ar archive embeds file mtime headers',
      'Toggle "Normalized ELF Parity" above to see the fix.'
    ]);
    expect(pairs(PARITY_SPEC)).toEqual(['phase1->phase2', 'phase2->phase3']);
  });
});

// ---------- Embedded toolchains ----------
describe('embedded specs', () => {
  it('are valid', () => {
    expect(validateSpec(EMBEDDED_GOOD_SPEC)).toEqual([]);
    expect(validateSpec(EMBEDDED_BAD_SPEC)).toEqual([]);
  });
  it('keep every text string and connection', () => {
    expectTexts(EMBEDDED_GOOD_SPEC, [
      'EXECUTION PLATFORM (linux_x86_64 CI / RBE Worker) — Tools run here via cfg="exec"',
      'ARXML / Simulink Codegen', 'declare_directory (TreeArtifact)',
      'Proprietary Compiler Sandbox', 'FS Sandbox ON · requires-network=1',
      'Local FlexLM Proxy Pool', 'Scoped RBE worker pool',
      'TARGET PLATFORMS (1:N Split Transition builds multiple ECU variants in 1 graph)',
      'ecu_adas_arm_r52', 'select() -> can_driver_r52.c',
      'ecu_powertrain_tricore', 'select() -> can_driver_tc39.c',
      'linux_sil_simulator', 'Runs fast bazel test SIL on host'
    ]);
    expect(pairs(EMBEDDED_GOOD_SPEC)).toEqual([
      'codegen->compiler', 'compiler->ecu_adas', 'compiler->ecu_powertrain', 'compiler->flexlm', 'compiler->sil_sim'
    ]);
    expectTexts(EMBEDDED_BAD_SPEC, [
      'ANTI-PATTERN: --spawn_strategy=local + --cpu / --copt FLAG SOUP',
      '1. Global Sandbox OFF', 'Undeclared headers pass', 'locally & fail in CI.', 'Hermeticity destroyed!',
      '2. --copt Leaks to Host', 'ARM flags leak into host', 'codegen tools -> crash!', 'No exec/target split',
      '3. Cache Thrashing', 'Every --define=VAR flag', 'invalidates analysis graph.', 'Slow multi-ECU builds'
    ]);
    expect(EMBEDDED_BAD_SPEC.edges).toEqual([]);
  });
});

// ---------- Skyframe DAGs ----------
const SCENARIOS: Record<string, Record<string, SkyNodeState>> = {
  clean: { math_cc: 'cached', ctrl_cc: 'cached', build_pkg: 'cached', act_math: 'cached', act_ctrl: 'cached', act_link: 'cached', act_test: 'cached' },
  logic_edit: { math_cc: 'changed', ctrl_cc: 'cached', build_pkg: 'cached', act_math: 'rerun', act_ctrl: 'cached', act_link: 'rerun', act_test: 'rerun' },
  comment_edit: { math_cc: 'changed', ctrl_cc: 'cached', build_pkg: 'cached', act_math: 'rerun', act_ctrl: 'cached', act_link: 'pruned', act_test: 'pruned' },
  sibling_build: { math_cc: 'cached', ctrl_cc: 'cached', build_pkg: 'changed', act_math: 'pruned', act_ctrl: 'rerun', act_link: 'rerun', act_test: 'rerun' }
};

describe('earlyCutoffSpec', () => {
  const specs = Object.values(SCENARIOS).map(earlyCutoffSpec);
  it('is valid and structure-stable across every scenario', () => expectStable(specs));
  it('keeps every text string and connection', () => {
    expectTexts(earlyCutoffSpec(SCENARIOS.comment_edit), [
      'SHA SAME: STOP!', 'math.cc', '//lib/BUILD', 'control.cc',
      'CppCompile(math)', 'emits math.o', 'CppCompile(control)', 'emits control.o',
      'CppLink', 'ecu_fw.elf', 'ecu_test', 'SIL suite',
      'DIRTY SOURCE', 'RE-EXECUTED', 'PRUNED (SKIPPED)', 'CACHED HIT'
    ]);
    expect(pairs(specs[0])).toEqual([
      'act_ctrl->act_link', 'act_link->act_test', 'act_math->act_link',
      'build_pkg->act_ctrl', 'build_pkg->act_math', 'ctrl_cc->act_ctrl', 'math_cc->act_math'
    ]);
  });
  it('prunes the downstream link when only a comment changes', () => {
    const spec = earlyCutoffSpec(SCENARIOS.comment_edit);
    const node = (id: string) => spec.nodes.find((n) => n.id === id)!;
    expect(node('math_cc').tone).toBe('bad');
    expect(node('act_math').tone).toBe('warn');
    expect(node('act_link').tone).toBe('good');
    expect(node('act_link').tone).not.toBe('bad');
    expect(node('act_link').sublabel).toContain('PRUNED (SKIPPED)');
    expect(node('act_test').sublabel).toContain('PRUNED (SKIPPED)');
    const cutoff = spec.edges.find((e) => e.id === 'act_math-act_link')!;
    expect(cutoff.hideLabel).toBe(false);
    // A real logic edit re-runs the link instead and shows no cutoff label.
    const logic = earlyCutoffSpec(SCENARIOS.logic_edit);
    expect(logic.nodes.find((n) => n.id === 'act_link')!.tone).toBe('warn');
    expect(logic.edges.find((e) => e.id === 'act_math-act_link')!.hideLabel).toBe(true);
  });
});

describe('dagLayersSpec', () => {
  const layers = ['target', 'configured', 'action'] as const;
  it('every layer is valid with its own id', () => {
    const specs = layers.map(dagLayersSpec);
    for (const s of specs) expect(validateSpec(s)).toEqual([]);
    expect(new Set(specs.map((s) => s.id)).size).toBe(3);
    expect(dagLayersSpec('target')).toBe(dagLayersSpec('target'));
  });
  it('keeps every text string and connection', () => {
    expectTexts(dagLayersSpec('target'), [
      'LAYER 1: TARGET GRAPH (bazel query) — Unconfigured; ALL select() branches visible',
      '//app:ecu_fw', '//gen:arxml_tool', '//lib:hal (select())',
      '//lib:hal_arm64 (branch A)', '//lib:hal_x86_sim (branch B)'
    ]);
    expect(pairs(dagLayersSpec('target'))).toEqual(['app->gen', 'app->hal', 'hal->hal_a', 'hal->hal_b']);
    expectTexts(dagLayersSpec('configured'), [
      'LAYER 2: CONFIGURED TARGET GRAPH (bazel cquery) — Platforms, Transitions & select() resolved!',
      '//app:ecu_fw', '[target: arm64-opt]', '//gen:arxml_tool', '[exec: linux-x86_64]',
      '//lib:hal_arm64', 'x86 branch dropped by select()',
      '//lib:math [exec: x86_64]', 'Same target, 2 configs!',
      '//lib:math [target: arm64]', 'Zero collision in Skyframe', 'cfg=exec'
    ]);
    expect(pairs(dagLayersSpec('configured'))).toEqual(['app->gen', 'app->hal', 'gen->math_exec', 'hal->math_target']);
    expectTexts(dagLayersSpec('action'), [
      'LAYER 3: BIPARTITE ACTION-ARTIFACT GRAPH (bazel aquery) — Exact commands & SHA-256 blobs',
      'math.cc', 'CppCompile', 'arm-gcc -O2 ...', 'math.o', 'CppLink', 'arm-ld ...', 'ecu_fw.elf',
      'Pills = Artifacts (Files/Digests) · Rectangles = Actions (Cacheable Commands)'
    ]);
    expect(pairs(dagLayersSpec('action'))).toEqual(['compile->obj', 'link->elf', 'obj->link', 'src->compile']);
  });
});

// ---------- Merkle ----------
/** Same derivation as the lab's `nodes`, `compileHit`, `linkHit`, `earlyCutoffTriggered`. */
function merkleView(src: string, opt: string, path: string, arch: string): MerkleView {
  const baseline = computeTree(BASELINE_SRC, BASELINE_OPT, BASELINE_PATH, BASELINE_ARCH);
  const cur = computeTree(src, opt, path, arch);
  const ch = (a: { hash: string }, b: { hash: string }) => a.hash !== b.hash;
  const compileHit = cur.action.hash === baseline.action.hash;
  const linkHit = cur.linkAction.hash === baseline.linkAction.hash;
  return {
    nodes: {
      cc: { digest: cur.cc, changed: ch(cur.cc, baseline.cc) },
      h: { digest: cur.h, changed: false },
      tc: { digest: cur.tcDir, changed: false },
      mathDir: { digest: cur.mathDir, changed: ch(cur.mathDir, baseline.mathDir) },
      rootDir: { digest: cur.rootDir, changed: ch(cur.rootDir, baseline.rootDir) },
      cmd: { digest: cur.cmd, changed: ch(cur.cmd, baseline.cmd) },
      action: { digest: cur.action, changed: ch(cur.action, baseline.action) },
      link: { digest: cur.linkAction, changed: ch(cur.linkAction, baseline.linkAction) }
    },
    optFlag: opt,
    platformArch: arch,
    compileHit,
    linkHit,
    earlyCutoffTriggered: !compileHit && linkHit
  };
}

describe('merkleSpec', () => {
  const COMMENT = '#include "math/fixed_point.h"\n// safety clamp comment\nint clamp(int x, int max) { return x > max ? max : x; }\n';
  const LOGIC = '#include "math/fixed_point.h"\nint clamp(int x, int max) { return x >= max ? max : x; }\n';
  const views = {
    baseline: merkleView(BASELINE_SRC, BASELINE_OPT, BASELINE_PATH, BASELINE_ARCH),
    comment: merkleView(COMMENT, BASELINE_OPT, BASELINE_PATH, BASELINE_ARCH),
    logic: merkleView(LOGIC, BASELINE_OPT, BASELINE_PATH, BASELINE_ARCH),
    leak: merkleView(BASELINE_SRC, BASELINE_OPT, '/Users/dev/.local/bin:/bin:/usr/bin', BASELINE_ARCH),
    o3: merkleView(BASELINE_SRC, '-O3', BASELINE_PATH, BASELINE_ARCH),
    arm: merkleView(BASELINE_SRC, BASELINE_OPT, BASELINE_PATH, 'darwin-arm64')
  };
  const specs = Object.values(views).map(merkleSpec);

  it('is valid and structure-stable across every preset', () => expectStable(specs));

  it('marks the changed nodes bad exactly when the lab flags them changed', () => {
    for (const [name, view] of Object.entries(views)) {
      const spec = merkleSpec(view);
      for (const [id, nv] of Object.entries(view.nodes)) {
        const tone = spec.nodes.find((n) => n.id === id)!.tone;
        if (id === 'link' && view.earlyCutoffTriggered) expect(tone, `${name}:${id}`).toBe('good');
        else expect(tone, `${name}:${id}`).toBe(nv.changed ? 'bad' : 'good');
      }
    }
    const baseline = merkleSpec(views.baseline);
    expect(baseline.nodes.filter((n) => n.tone === 'bad')).toEqual([]);
    const logic = merkleSpec(views.logic);
    expect(logic.nodes.filter((n) => n.tone === 'bad').map((n) => n.id).sort()).toEqual(
      ['action', 'cc', 'link', 'mathDir', 'rootDir'].sort()
    );
    const flags = merkleSpec(views.o3);
    expect(flags.nodes.filter((n) => n.tone === 'bad').map((n) => n.id).sort()).toEqual(
      ['action', 'cmd', 'link'].sort()
    );
  });

  it('shows the early cutoff when only a comment changes', () => {
    expect(views.comment.earlyCutoffTriggered).toBe(true);
    const spec = merkleSpec(views.comment);
    const link = spec.nodes.find((n) => n.id === 'link')!;
    expect(link.tone).toBe('good');
    expect(link.sublabel).toContain('EARLY CUTOFF HIT!');
    expect(spec.nodes.find((n) => n.id === 'action')!.tone).toBe('bad');
    expect(spec.edges.find((e) => e.id === 'action-link')!.dashed).toBe(true);
  });

  it('keeps every text string and connection', () => {
    expectTexts(specs[0], [
      'L1: LEAF FILES', 'L2: SORTED MERKLE DIRS', 'L3: ROOT + COMMAND', 'L4: AC KEY -> LINK',
      'fixed_point.cc', 'fixed_point.h', 'Dir("math") [sorted]', 'Dir("toolchain")',
      '500MB subtree · 0 B upload', 'D_input_root', 'D_cmd (Command)',
      'ACTION CACHE KEY', 'D_action (CppCompile)', 'Downstream CppLink',
      '-O2 · linux-x86_64', 'AC HIT (SKIPPED)', 'CACHED HIT'
    ]);
    const joined = texts(specs[0]).join('\n');
    for (const part of ['· CACHED', '· UNTOUCHED', 'Merkle Root (']) expect(joined).toContain(part);
    const logicText = texts(merkleSpec(views.logic)).join('\n');
    for (const part of ['· REHASHED', 'AC MISS (RUNS)', 'RE-LINKS (.o CHANGED)']) expect(logicText).toContain(part);
    expect(pairs(specs[0])).toEqual([
      'action->link', 'cc->mathDir', 'cmd->action', 'h->mathDir', 'mathDir->rootDir', 'rootDir->action', 'tc->rootDir'
    ]);
  });

  it('every node id is a lab inspector id and selectable', () => {
    const selectable = specs[0].nodes.filter((n) => n.selectable !== false).map((n) => n.id).sort();
    expect(selectable).toEqual(['action', 'cc', 'cmd', 'h', 'link', 'mathDir', 'rootDir', 'tc']);
  });
});

describe('edge visibility options', () => {
  it('hidden and hideLabel change drawing only, never the structure', () => {
    const edge = { id: 'e', source: 'a', target: 'b', label: 'L' };
    expect(toFlowEdge(edge).hidden).toBe(false);
    expect(toFlowEdge({ ...edge, hidden: true }).hidden).toBe(true);
    expect(toFlowEdge(edge).label).toBe('L');
    expect(toFlowEdge({ ...edge, hideLabel: true }).label).toBeUndefined();
  });
});
