import { digestOf, type Digest } from '#lib/utils/sha256';
import type { DiagramSpec, Tone } from './types';

export const HEADER_CODE = '#pragma once\nint clamp(int x, int max);\n';
export const COMPILER_BLOB = '<pinned arm-none-eabi-g++ 13.2.1 binary>';
export const BASELINE_SRC = '#include "math/fixed_point.h"\nint clamp(int x, int max) { return x > max ? max : x; }\n';
export const BASELINE_OPT = '-O2';
export const BASELINE_PATH = '/bin:/usr/bin';
export const BASELINE_ARCH = 'linux-x86_64';


function stripCommentsAndWhitespace(src: string): string {
  return src
    .split('\n')
    .map((line) => line.replace(/\/\/.*$/, '').trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

export function computeTree(
  src: string,
  flag: string,
  path: string,
  arch: string
): {
  cc: Digest;
  h: Digest;
  compiler: Digest;
  mathDir: Digest;
  tcDir: Digest;
  rootDir: Digest;
  cmd: Digest;
  action: Digest;
  objOut: Digest;
  linkAction: Digest;
  payloads: Record<string, string>;
} {
  const cc = digestOf(src);
  const h = digestOf(HEADER_CODE);
  const compiler = digestOf(COMPILER_BLOB);

  // Canonical lexicographic sort by UTF-8 name: fixed_point.cc before fixed_point.h
  const mathDirPayload = [
    `FILE:fixed_point.cc:${cc.hash}:${cc.sizeBytes}:exec=false`,
    `FILE:fixed_point.h:${h.hash}:${h.sizeBytes}:exec=false`
  ].join('\n');
  const mathDir = digestOf(mathDirPayload);

  const tcDirPayload = `FILE:arm-none-eabi-g++:${compiler.hash}:${compiler.sizeBytes}:exec=true`;
  const tcDir = digestOf(tcDirPayload);

  // Canonical sorted root directory: math before toolchain
  const rootDirPayload = [
    `DIR:math:${mathDir.hash}:${mathDir.sizeBytes}`,
    `DIR:toolchain:${tcDir.hash}:${tcDir.sizeBytes}`
  ].join('\n');
  const rootDir = digestOf(rootDirPayload);

  // Canonical Command protobuf representation (env vars sorted by name)
  const cmdPayload = [
    `arguments=["toolchain/arm-none-eabi-g++","${flag}","-c","math/fixed_point.cc","-o","bazel-out/math/fixed_point.o"]`,
    `environment_variables=[{"name":"PATH","value":"${path}"}]`,
    `output_paths=["bazel-out/math/fixed_point.o"]`,
    `platform={"arch":"${arch}"}`
  ].join('\n');
  const cmd = digestOf(cmdPayload);

  // Final Action protobuf = Command Digest + Input Root Digest
  const actionPayload = [
    `command_digest=${cmd.hash}/${cmd.sizeBytes}`,
    `input_root_digest=${rootDir.hash}/${rootDir.sizeBytes}`,
    `do_not_cache=false`
  ].join('\n');
  const action = digestOf(actionPayload);

  // Simulated deterministic compiler output (.o): depends only on semantic AST + optFlag + arch
  const objPayload = `ELF_OBJ_TEXT:${stripCommentsAndWhitespace(src)}|OPT:${flag}|ARCH:${arch}`;
  const objOut = digestOf(objPayload);

  // Downstream CppLink Action depends ONLY on fixed_point.o digest (not raw source comments!)
  const linkPayload = [
    `command_digest=ld_ecu_firmware_v1`,
    `input_obj=fixed_point.o:${objOut.hash}/${objOut.sizeBytes}`
  ].join('\n');
  const linkAction = digestOf(linkPayload);

  return {
    cc,
    h,
    compiler,
    mathDir,
    tcDir,
    rootDir,
    cmd,
    action,
    objOut,
    linkAction,
    payloads: {
      cc: src,
      h: HEADER_CODE,
      tc: tcDirPayload,
      mathDir: mathDirPayload,
      rootDir: rootDirPayload,
      cmd: cmdPayload,
      action: actionPayload,
      link: linkPayload
    }
  };
}


/** What the drawing needs from each lab node. */
export interface MerkleNodeView {
  digest: Digest;
  changed: boolean;
}

/** The lab's reactive values that the drawing depends on. */
export interface MerkleView {
  nodes: Record<string, MerkleNodeView>;
  optFlag: string;
  platformArch: string;
  compileHit: boolean;
  linkHit: boolean;
  earlyCutoffTriggered: boolean;
}

/**
 * 4-layer SHA-256 Merkle tree and action digest (dependency/tree diagram) for LabHashMathMerkle.
 * Node ids equal the lab's `selectedNodeId` keys. Only tones and sublabels vary with the view, so
 * typing in the lab never re-runs layout. Each layer column is a decorative group.
 */
export function merkleSpec(view: MerkleView): DiagramSpec {
  const n = (id: string): MerkleNodeView => view.nodes[id] ?? { digest: { hash: '', sizeBytes: 0 }, changed: false };
  const tone = (id: string, specialGreen = false): Tone => (specialGreen || !n(id).changed ? 'good' : 'bad');
  const hash = (id: string, len: number) => `${n(id).digest.hash.slice(0, len)}…`;
  const size = (id: string) => n(id).digest.sizeBytes;
  const leaf = (id: string, label: string, status: string, parent: string) => ({
    id,
    label,
    sublabel: `${hash(id, 12)}\n${size(id)} B · ${status}`,
    tone: tone(id),
    parent,
    width: 200,
    height: 84
  });
  return {
    id: 'merkle-action-digest',
    title: '4-Layer SHA-256 Merkle Tree and Action Digest',
    direction: 'RIGHT',
    nodes: [
      { id: 'layer1', label: 'L1: LEAF FILES', selectable: false },
      { id: 'layer2', label: 'L2: SORTED MERKLE DIRS', selectable: false },
      { id: 'layer3', label: 'L3: ROOT + COMMAND', selectable: false },
      { id: 'layer4', label: 'L4: AC KEY -> LINK', selectable: false },
      leaf('cc', 'fixed_point.cc', n('cc').changed ? 'REHASHED' : 'CACHED', 'layer1'),
      leaf('h', 'fixed_point.h', 'UNTOUCHED', 'layer1'),
      {
        id: 'mathDir',
        label: 'Dir("math") [sorted]',
        sublabel: `${hash('mathDir', 12)}\n${size('mathDir')} B`,
        tone: tone('mathDir'),
        parent: 'layer2',
        width: 200,
        height: 84
      },
      {
        id: 'tc',
        label: 'Dir("toolchain")',
        sublabel: `${hash('tc', 12)}\n500MB subtree · 0 B upload`,
        tone: 'good',
        parent: 'layer2',
        width: 200,
        height: 84
      },
      {
        id: 'rootDir',
        label: 'D_input_root',
        sublabel: `${hash('rootDir', 14)}\nMerkle Root (${size('rootDir')} B)`,
        tone: tone('rootDir'),
        parent: 'layer3',
        width: 200,
        height: 84
      },
      {
        id: 'cmd',
        label: 'D_cmd (Command)',
        sublabel: `${hash('cmd', 14)}\n${view.optFlag} · ${view.platformArch}`,
        tone: tone('cmd'),
        parent: 'layer3',
        width: 200,
        height: 84
      },
      {
        id: 'action',
        label: 'D_action (CppCompile)',
        sublabel: `ACTION CACHE KEY\n${hash('action', 16)}\n${view.compileHit ? 'AC HIT (SKIPPED)' : 'AC MISS (RUNS)'}`,
        tone: tone('action'),
        parent: 'layer4',
        width: 220,
        height: 100
      },
      {
        id: 'link',
        label: 'Downstream CppLink',
        sublabel: `${hash('link', 14)}\n${
          view.earlyCutoffTriggered ? 'EARLY CUTOFF HIT!' : view.linkHit ? 'CACHED HIT' : 'RE-LINKS (.o CHANGED)'
        }`,
        tone: tone('link', view.earlyCutoffTriggered),
        parent: 'layer4',
        width: 220,
        height: 84
      }
    ],
    edges: [
      { id: 'cc-mathDir', source: 'cc', target: 'mathDir', tone: tone('cc') },
      { id: 'h-mathDir', source: 'h', target: 'mathDir', tone: tone('h') },
      { id: 'mathDir-rootDir', source: 'mathDir', target: 'rootDir', tone: tone('mathDir') },
      { id: 'tc-rootDir', source: 'tc', target: 'rootDir', tone: tone('tc') },
      { id: 'rootDir-action', source: 'rootDir', target: 'action', tone: tone('rootDir') },
      { id: 'cmd-action', source: 'cmd', target: 'action', tone: tone('cmd') },
      {
        id: 'action-link',
        source: 'action',
        target: 'link',
        tone: tone('link', view.earlyCutoffTriggered),
        dashed: view.earlyCutoffTriggered
      }
    ]
  };
}
