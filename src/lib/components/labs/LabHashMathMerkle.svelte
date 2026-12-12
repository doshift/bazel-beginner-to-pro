<script lang="ts">
  import { digestOf, hammingDistanceHex, type Digest } from '$lib/utils/sha256';
  import CodeBlockView from '$lib/components/CodeBlockView.svelte';

  interface MerkleNode {
    id: string;
    label: string;
    layer: string;
    digest: Digest;
    payload: string;
    changed: boolean;
  }

  const HEADER_CODE = '#pragma once\nint clamp(int x, int max);\n';
  const COMPILER_BLOB = '<pinned arm-none-eabi-g++ 13.2.1 binary>';
  const BASELINE_SRC = '#include "math/fixed_point.h"\nint clamp(int x, int max) { return x > max ? max : x; }\n';
  const BASELINE_OPT = '-O2';
  const BASELINE_PATH = '/bin:/usr/bin';
  const BASELINE_ARCH = 'linux-x86_64';

  let sourceCode = $state<string>(BASELINE_SRC);
  let optFlag = $state<'-O2' | '-O3'>(BASELINE_OPT);
  let pathEnv = $state<string>(BASELINE_PATH);
  let platformArch = $state<'linux-x86_64' | 'darwin-arm64'>(BASELINE_ARCH);
  let selectedNodeId = $state<string>('action');
  let showLookupDetails = $state<'reapi' | 'local'>('reapi');

  function stripCommentsAndWhitespace(src: string): string {
    return src
      .split('\n')
      .map((line) => line.replace(/\/\/.*$/, '').trim())
      .filter((line) => line.length > 0)
      .join('\n');
  }

  function computeTree(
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

  const baseline = computeTree(BASELINE_SRC, BASELINE_OPT, BASELINE_PATH, BASELINE_ARCH);

  const current = $derived(computeTree(sourceCode, optFlag, pathEnv, platformArch));

  const nodes = $derived<Record<string, MerkleNode>>({
    cc: { id: 'cc', label: 'math/fixed_point.cc', layer: 'Layer 1 · FileNode', digest: current.cc, payload: current.payloads.cc, changed: current.cc.hash !== baseline.cc.hash },
    h: { id: 'h', label: 'math/fixed_point.h', layer: 'Layer 1 · FileNode', digest: current.h, payload: current.payloads.h, changed: false },
    tc: { id: 'tc', label: 'toolchain/ dir', layer: 'Layer 2 · Directory (Untouched)', digest: current.tcDir, payload: current.payloads.tc, changed: false },
    mathDir: { id: 'mathDir', label: 'Dir("math")', layer: 'Layer 2 · Sorted Directory Proto', digest: current.mathDir, payload: current.payloads.mathDir, changed: current.mathDir.hash !== baseline.mathDir.hash },
    rootDir: { id: 'rootDir', label: 'Input Root Digest', layer: 'Layer 2 · Merkle Root', digest: current.rootDir, payload: current.payloads.rootDir, changed: current.rootDir.hash !== baseline.rootDir.hash },
    cmd: { id: 'cmd', label: 'Command Digest', layer: 'Layer 3 · Command Proto', digest: current.cmd, payload: current.payloads.cmd, changed: current.cmd.hash !== baseline.cmd.hash },
    action: { id: 'action', label: 'Action Digest (Key)', layer: 'Layer 4 · Action Cache Key', digest: current.action, payload: current.payloads.action, changed: current.action.hash !== baseline.action.hash },
    link: { id: 'link', label: 'Downstream CppLink', layer: 'Early-Cutoff Check', digest: current.linkAction, payload: current.payloads.link, changed: current.linkAction.hash !== baseline.linkAction.hash }
  });

  const flippedBits = $derived(hammingDistanceHex(baseline.action.hash, current.action.hash));
  const flippedPct = $derived(((flippedBits / 256) * 100).toFixed(1));
  const compileHit = $derived(current.action.hash === baseline.action.hash);
  const linkHit = $derived(current.linkAction.hash === baseline.linkAction.hash);
  const earlyCutoffTriggered = $derived(!compileHit && linkHit);
  const activeNode = $derived(nodes[selectedNodeId] ?? nodes.action);

  function applyPreset(preset: 'baseline' | 'comment' | 'logic' | 'leak_path' | 'flag_o3'): void {
    sourceCode = BASELINE_SRC;
    optFlag = BASELINE_OPT;
    pathEnv = BASELINE_PATH;
    platformArch = BASELINE_ARCH;

    if (preset === 'comment') {
      sourceCode = '#include "math/fixed_point.h"\n// safety clamp comment\nint clamp(int x, int max) { return x > max ? max : x; }\n';
    } else if (preset === 'logic') {
      sourceCode = '#include "math/fixed_point.h"\nint clamp(int x, int max) { return x >= max ? max : x; }\n';
    } else if (preset === 'leak_path') {
      pathEnv = '/Users/dev/.local/bin:/bin:/usr/bin';
    } else if (preset === 'flag_o3') {
      optFlag = '-O3';
    }
  }

  function stroke(changed: boolean, specialGreen = false): string {
    if (specialGreen) return '#3fb950';
    return changed ? '#f85149' : '#3fb950';
  }

  function fill(changed: boolean, specialGreen = false): string {
    if (specialGreen) return 'rgba(63,185,80,0.16)';
    return changed ? 'rgba(248,81,73,0.14)' : 'rgba(63,185,80,0.10)';
  }
</script>

<!-- Mathematical Formulas Strip -->
<div class="two-col" style="margin-bottom:12px;">
  <div class="box" style="margin-bottom:0; border-left:3px solid var(--accent);">
    <div class="box-title" style="color:var(--accent);">1. Digest Tuple & Birthday Collision Bound</div>
    <div style="font-family:var(--font-mono); font-size:12px; color:#e8ecf3; margin-bottom:4px;">
      D(m) = (SHA256(m), |m|) · 256-bit space = 2²⁵⁶ ≈ 1.15 × 10⁷⁷
    </div>
    <div style="font-size:12px; color:var(--text-secondary);">
      Even with <strong>n = 10¹²</strong> cached artifacts: <code>P(collision) ≈ n² / 2²⁵⁷ ≈ 4.3 × 10⁻⁵⁴</code> — safer than ECC RAM bit flips.
    </div>
  </div>

  <div class="box" style="margin-bottom:0; border-left:3px solid {compileHit ? 'var(--good)' : 'var(--bad)'};">
    <div class="box-title" style="color:{compileHit ? 'var(--good)' : 'var(--bad)'};">2. Live Avalanche Effect & Lookup Verdict</div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-family:var(--font-mono); font-size:12px;">
      <span>Hamming Diff: <strong>{flippedBits}/256 bits ({flippedPct}%)</strong></span>
      <span class="badge {compileHit ? 'badge-good' : 'badge-bad'}">
        AC[D_action]: {compileHit ? 'CACHE HIT' : 'CACHE MISS'}
      </span>
    </div>
    <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
      {#if compileHit}
        All 256 bits match Baseline — <strong>0 bytes uploaded, 0 actions run</strong>.
      {:else if earlyCutoffTriggered}
        <strong style="color:var(--good);">EARLY CUTOFF!</strong> Compile missed, but output <code>fixed_point.o</code> hash stayed identical → <strong>CppLink is a CACHE HIT!</strong>
      {:else}
        Single input difference scrambled ~50% of Action Digest bits → <strong>Compile & Link MISS</strong> (unchanged <code>toolchain/</code> subtree NOT re-uploaded).
      {/if}
    </div>
  </div>
</div>

<!-- Interactive Merkle Tree Stage -->
<div class="diagram-stage">
  <div class="diagram-toolbar">
    <div style="display:flex; gap:5px; flex-wrap:wrap;">
      <button type="button" class="chip" onclick={() => applyPreset('baseline')}>1. Baseline (HIT)</button>
      <button type="button" class="chip" onclick={() => applyPreset('comment')}>2. Add Comment (Early Cutoff)</button>
      <button type="button" class="chip" onclick={() => applyPreset('logic')}>3. Change Logic (Full Miss)</button>
      <button type="button" class="chip" onclick={() => applyPreset('leak_path')}>4. Leak Dev PATH (Avalanche)</button>
      <button type="button" class="chip" onclick={() => applyPreset('flag_o3')}>5. Flip -O3 Flag</button>
    </div>
    <span class="badge badge-accent">Real SHA-256 · Click any node for raw payload</span>
  </div>

  <svg viewBox="0 0 880 315" class="diagram-svg" role="img" aria-label="4-Layer SHA-256 Merkle Tree and Action Digest">
    <!-- Layer Labels -->
    <text x="16" y="20" fill="#768195" font-size="10" font-family="monospace">L1: LEAF FILES</text>
    <text x="215" y="20" fill="#768195" font-size="10" font-family="monospace">L2: SORTED MERKLE DIRS</text>
    <text x="435" y="20" fill="#768195" font-size="10" font-family="monospace">L3: ROOT + COMMAND</text>
    <text x="670" y="20" fill="#768195" font-size="10" font-family="monospace">L4: AC KEY -> LINK</text>

    <!-- Edges -->
    <line x1="185" y1="68" x2="220" y2="95" stroke={stroke(nodes.cc.changed)} stroke-width="2" />
    <line x1="185" y1="145" x2="220" y2="115" stroke={stroke(nodes.h.changed)} stroke-width="1.8" />
    <line x1="395" y1="105" x2="435" y2="105" stroke={stroke(nodes.mathDir.changed)} stroke-width="2" />
    <line x1="395" y1="228" x2="435" y2="128" stroke={stroke(nodes.tc.changed)} stroke-width="1.8" />

    <line x1="620" y1="105" x2="665" y2="132" stroke={stroke(nodes.rootDir.changed)} stroke-width="2.2" />
    <line x1="620" y1="225" x2="665" y2="162" stroke={stroke(nodes.cmd.changed)} stroke-width="2.2" />

    <line x1="762" y1="185" x2="762" y2="215" stroke={stroke(nodes.link.changed, earlyCutoffTriggered)} stroke-width="2.2" stroke-dasharray={earlyCutoffTriggered ? '5 3' : 'none'} />

    <!-- L1: fixed_point.cc -->
    <g class="svg-clickable" onclick={() => (selectedNodeId = 'cc')}>
      <rect x="15" y="38" width="170" height="62" rx="5" fill={fill(nodes.cc.changed)} stroke={stroke(nodes.cc.changed)} stroke-width={selectedNodeId === 'cc' ? '2.8' : '1.8'} />
      <text x="100" y="59" fill="#fff" font-size="11.5" font-weight="600" text-anchor="middle">fixed_point.cc</text>
      <text x="100" y="77" fill={stroke(nodes.cc.changed)} font-size="10" font-family="monospace" text-anchor="middle">{nodes.cc.digest.hash.slice(0, 12)}…</text>
      <text x="100" y="92" fill="#94a3b8" font-size="9.5" text-anchor="middle">{nodes.cc.digest.sizeBytes} B · {nodes.cc.changed ? 'REHASHED' : 'CACHED'}</text>
    </g>

    <!-- L1: fixed_point.h -->
    <g class="svg-clickable" onclick={() => (selectedNodeId = 'h')}>
      <rect x="15" y="116" width="170" height="62" rx="5" fill={fill(false)} stroke={stroke(false)} stroke-width={selectedNodeId === 'h' ? '2.8' : '1.8'} />
      <text x="100" y="137" fill="#fff" font-size="11.5" font-weight="600" text-anchor="middle">fixed_point.h</text>
      <text x="100" y="155" fill="#3fb950" font-size="10" font-family="monospace" text-anchor="middle">{nodes.h.digest.hash.slice(0, 12)}…</text>
      <text x="100" y="170" fill="#94a3b8" font-size="9.5" text-anchor="middle">{nodes.h.digest.sizeBytes} B · UNTOUCHED</text>
    </g>

    <!-- L2: Dir(math) -->
    <g class="svg-clickable" onclick={() => (selectedNodeId = 'mathDir')}>
      <rect x="220" y="72" width="175" height="66" rx="5" fill={fill(nodes.mathDir.changed)} stroke={stroke(nodes.mathDir.changed)} stroke-width={selectedNodeId === 'mathDir' ? '2.8' : '1.8'} />
      <text x="307" y="94" fill="#fff" font-size="11.5" font-weight="600" text-anchor="middle">Dir("math") [sorted]</text>
      <text x="307" y="112" fill={stroke(nodes.mathDir.changed)} font-size="10" font-family="monospace" text-anchor="middle">{nodes.mathDir.digest.hash.slice(0, 12)}…</text>
      <text x="307" y="128" fill="#94a3b8" font-size="9.5" text-anchor="middle">{nodes.mathDir.digest.sizeBytes} B</text>
    </g>

    <!-- L2: Dir(toolchain) -->
    <g class="svg-clickable" onclick={() => (selectedNodeId = 'tc')}>
      <rect x="220" y="195" width="175" height="66" rx="5" fill={fill(false)} stroke={stroke(false)} stroke-width={selectedNodeId === 'tc' ? '2.8' : '1.8'} />
      <text x="307" y="217" fill="#fff" font-size="11.5" font-weight="600" text-anchor="middle">Dir("toolchain")</text>
      <text x="307" y="235" fill="#3fb950" font-size="10" font-family="monospace" text-anchor="middle">{nodes.tc.digest.hash.slice(0, 12)}…</text>
      <text x="307" y="251" fill="#94a3b8" font-size="9.5" text-anchor="middle">500MB subtree · 0 B upload</text>
    </g>

    <!-- L3: Input Root -->
    <g class="svg-clickable" onclick={() => (selectedNodeId = 'rootDir')}>
      <rect x="435" y="72" width="185" height="68" rx="6" fill={fill(nodes.rootDir.changed)} stroke={stroke(nodes.rootDir.changed)} stroke-width={selectedNodeId === 'rootDir' ? '2.8' : '2'} />
      <text x="527" y="95" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">D_input_root</text>
      <text x="527" y="113" fill={stroke(nodes.rootDir.changed)} font-size="10" font-family="monospace" text-anchor="middle">{nodes.rootDir.digest.hash.slice(0, 14)}…</text>
      <text x="527" y="129" fill="#94a3b8" font-size="9.5" text-anchor="middle">Merkle Root ({nodes.rootDir.digest.sizeBytes} B)</text>
    </g>

    <!-- L3: Command Digest -->
    <g class="svg-clickable" onclick={() => (selectedNodeId = 'cmd')}>
      <rect x="435" y="192" width="185" height="72" rx="6" fill={fill(nodes.cmd.changed)} stroke={stroke(nodes.cmd.changed)} stroke-width={selectedNodeId === 'cmd' ? '2.8' : '2'} />
      <text x="527" y="214" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">D_cmd (Command)</text>
      <text x="527" y="232" fill={stroke(nodes.cmd.changed)} font-size="10" font-family="monospace" text-anchor="middle">{nodes.cmd.digest.hash.slice(0, 14)}…</text>
      <text x="527" y="249" fill="#94a3b8" font-size="9.5" text-anchor="middle">{optFlag} · {platformArch}</text>
    </g>

    <!-- L4: Final Action Digest -->
    <g class="svg-clickable" onclick={() => (selectedNodeId = 'action')}>
      <rect x="665" y="102" width="200" height="82" rx="6" fill={fill(nodes.action.changed)} stroke={stroke(nodes.action.changed)} stroke-width={selectedNodeId === 'action' ? '3' : '2.2'} />
      <text x="765" y="124" fill="#cbd5e1" font-size="10" font-family="monospace" text-anchor="middle">ACTION CACHE KEY</text>
      <text x="765" y="143" fill="#fff" font-size="12.5" font-weight="700" text-anchor="middle">D_action (CppCompile)</text>
      <text x="765" y="161" fill={stroke(nodes.action.changed)} font-size="10.5" font-family="monospace" text-anchor="middle">{nodes.action.digest.hash.slice(0, 16)}…</text>
      <text x="765" y="177" fill={stroke(nodes.action.changed)} font-size="9.5" font-family="monospace" text-anchor="middle">{compileHit ? 'AC HIT (SKIPPED)' : 'AC MISS (RUNS)'}</text>
    </g>

    <!-- Downstream CppLink -->
    <g class="svg-clickable" onclick={() => (selectedNodeId = 'link')}>
      <rect x="665" y="215" width="200" height="72" rx="6" fill={fill(nodes.link.changed, earlyCutoffTriggered)} stroke={stroke(nodes.link.changed, earlyCutoffTriggered)} stroke-width={selectedNodeId === 'link' ? '2.8' : '2'} />
      <text x="765" y="237" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">Downstream CppLink</text>
      <text x="765" y="255" fill={stroke(nodes.link.changed, earlyCutoffTriggered)} font-size="10" font-family="monospace" text-anchor="middle">{nodes.link.digest.hash.slice(0, 14)}…</text>
      <text x="765" y="273" fill={stroke(nodes.link.changed, earlyCutoffTriggered)} font-size="9.5" font-family="monospace" text-anchor="middle">
        {earlyCutoffTriggered ? 'EARLY CUTOFF HIT!' : linkHit ? 'CACHED HIT' : 'RE-LINKS (.o CHANGED)'}
      </text>
    </g>
  </svg>
</div>

<!-- Live Controls + Canonical Payload Inspector -->
<div class="two-col">
  <div class="box">
    <div class="box-title">Live Input Controls (Edit Anything to Watch SHA-256 Cascade)</div>
    <div style="margin-bottom:8px;">
      <label style="font-size:11.5px; color:var(--text-muted); display:block; margin-bottom:4px;">math/fixed_point.cc</label>
      <textarea
        class="search-input"
        rows="3"
        style="font-family:var(--font-mono); font-size:11.5px; resize:vertical;"
        bind:value={sourceCode}
      ></textarea>
    </div>

    <div style="margin-bottom:8px;">
      <label style="font-size:11.5px; color:var(--text-muted); display:block; margin-bottom:4px;">PATH Environment Variable (try leaking /Users/dev)</label>
      <input class="search-input" type="text" style="font-family:var(--font-mono); font-size:11.5px;" bind:value={pathEnv} />
    </div>

    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">
      <button type="button" class="chip {optFlag === '-O2' ? 'active' : ''}" onclick={() => (optFlag = '-O2')}>Flag: -O2</button>
      <button type="button" class="chip {optFlag === '-O3' ? 'active' : ''}" onclick={() => (optFlag = '-O3')}>Flag: -O3</button>
      <button type="button" class="chip {platformArch === 'linux-x86_64' ? 'active' : ''}" onclick={() => (platformArch = 'linux-x86_64')}>linux-x86_64</button>
      <button type="button" class="chip {platformArch === 'darwin-arm64' ? 'active' : ''}" onclick={() => (platformArch = 'darwin-arm64')}>darwin-arm64</button>
    </div>
  </div>

  <div class="box">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
      <div class="box-title" style="margin:0;">Canonical Payload Fed Into SHA-256: {activeNode.label}</div>
      <span class="badge {activeNode.changed ? 'badge-bad' : 'badge-good'}">{activeNode.layer}</span>
    </div>
    <CodeBlockView
      variant={activeNode.changed ? 'bad' : 'good'}
      filename={`SHA256 = ${activeNode.digest.hash} (${activeNode.digest.sizeBytes} B)`}
      code={activeNode.payload}
    />
    <div style="display:flex; gap:6px; margin-top:8px;">
      <button type="button" class="chip {showLookupDetails === 'reapi' ? 'active' : ''}" onclick={() => (showLookupDetails = 'reapi')}>
        Remote/Disk Lookup (AC + CAS)
      </button>
      <button type="button" class="chip {showLookupDetails === 'local' ? 'active' : ''}" onclick={() => (showLookupDetails = 'local')}>
        Local Fast Path (ActionKeyCacher)
      </button>
    </div>
    <div style="font-size:12px; color:var(--text-secondary); margin-top:8px;">
      {#if showLookupDetails === 'reapi'}
        <strong>Two-Step Verified Lookup:</strong> (1) <code>GetActionResult(D_action)</code> fetches metadata in O(1); (2) <code>FindMissingBlobs</code> verifies every referenced output digest still exists in CAS. If any CAS blob was evicted by LRU, Bazel downgrades it to a <strong>Cache Miss</strong>.
      {:else}
        <strong>Local Workspace Fast Path:</strong> Inside <code>output_base</code>, Bazel skips building full Merkle protos. It checks <code>lstat(mtime, size, inode)</code> via Skyframe <code>FileStateValue</code> and streams <code>(action_key, argv, env, input_digests)</code> into a flat local <code>Fingerprint</code> in microseconds.
      {/if}
    </div>
  </div>
</div>
