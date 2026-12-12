<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Input } from '#lib/components/ui/input/index.js';
  import { Textarea } from '#lib/components/ui/textarea/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { activateOnKey } from '#lib/a11y';
  import { digestOf, hammingDistanceHex, type Digest } from '#lib/utils/sha256';
  import CodeBlock from '#lib/components/CodeBlock.svelte';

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
<div class="grid grid-cols-1 gap-3.5 lg:grid-cols-2 mb-3">
  <div class="rounded-md border border-border bg-card px-3.5 py-3 text-card-foreground mb-0 border-l-[3px] border-l-primary">
    <div class="mb-2 font-mono text-[11px] uppercase tracking-wide text-primary">1. Digest Tuple & Birthday Collision Bound</div>
    <div class="font-mono text-[12px] text-[#e8ecf3] mb-1">
      D(m) = (SHA256(m), |m|) · 256-bit space = 2²⁵⁶ ≈ 1.15 × 10⁷⁷
    </div>
    <div class="text-[12px] text-muted-foreground">
      Even with <strong>n = 10¹²</strong> cached artifacts: <code>P(collision) ≈ n² / 2²⁵⁷ ≈ 4.3 × 10⁻⁵⁴</code> — safer than ECC RAM bit flips.
    </div>
  </div>

  <div class="mb-0 rounded-md border border-l-[3px] border-border bg-card px-3.5 py-3 text-card-foreground {compileHit ? 'border-l-[#3fb950]' : 'border-l-[#f85149]'}">
    <div class="mb-2 font-mono text-[11px] uppercase tracking-wide {compileHit ? 'text-[#3fb950]' : 'text-[#f85149]'}">2. Live Avalanche Effect & Lookup Verdict</div>
    <div class="flex justify-between items-center gap-2 font-mono text-[12px]">
      <span>Hamming Diff: <strong>{flippedBits}/256 bits ({flippedPct}%)</strong></span>
      <Badge variant="outline" class={compileHit ? 'rounded-[3px] font-mono text-[10.5px] uppercase border-emerald-500/45 bg-emerald-500/15 text-emerald-400' : 'rounded-[3px] font-mono text-[10.5px] uppercase border-red-500/45 bg-red-500/15 text-red-400'}>
        AC[D_action]: {compileHit ? 'CACHE HIT' : 'CACHE MISS'}
      </Badge>
    </div>
    <div class="text-[12px] text-muted-foreground mt-1">
      {#if compileHit}
        All 256 bits match Baseline — <strong>0 bytes uploaded, 0 actions run</strong>.
      {:else if earlyCutoffTriggered}
        <strong class="text-[#3fb950]">EARLY CUTOFF!</strong> Compile missed, but output <code>fixed_point.o</code> hash stayed identical → <strong>CppLink is a CACHE HIT!</strong>
      {:else}
        Single input difference scrambled ~50% of Action Digest bits → <strong>Compile & Link MISS</strong> (unchanged <code>toolchain/</code> subtree NOT re-uploaded).
      {/if}
    </div>
  </div>
</div>

<!-- Interactive Merkle Tree Stage -->
<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex gap-[5px] flex-wrap">
      <Button type="button" onclick={() => applyPreset('baseline')} size="xs" variant="outline">1. Baseline (HIT)</Button>
      <Button type="button" onclick={() => applyPreset('comment')} size="xs" variant="outline">2. Add Comment (Early Cutoff)</Button>
      <Button type="button" onclick={() => applyPreset('logic')} size="xs" variant="outline">3. Change Logic (Full Miss)</Button>
      <Button type="button" onclick={() => applyPreset('leak_path')} size="xs" variant="outline">4. Leak Dev PATH (Avalanche)</Button>
      <Button type="button" onclick={() => applyPreset('flag_o3')} size="xs" variant="outline">5. Flip -O3 Flag</Button>
    </div>
    <Badge variant="outline" class="rounded-[3px] font-mono text-[10.5px] uppercase border-primary/45 bg-primary/15 text-primary">Real SHA-256 · Click any node for raw payload</Badge>
  </div>

  <svg viewBox="0 0 880 315" class="block h-auto w-full select-none" role="img" aria-label="4-Layer SHA-256 Merkle Tree and Action Digest">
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
    <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="fixed_point.cc" onclick={() => (selectedNodeId = 'cc')} onkeydown={activateOnKey(() => (selectedNodeId = 'cc'))}>
      <rect x="15" y="38" width="170" height="62" rx="5" fill={fill(nodes.cc.changed)} stroke={stroke(nodes.cc.changed)} stroke-width={selectedNodeId === 'cc' ? '2.8' : '1.8'} />
      <text x="100" y="59" fill="#fff" font-size="11.5" font-weight="600" text-anchor="middle">fixed_point.cc</text>
      <text x="100" y="77" fill={stroke(nodes.cc.changed)} font-size="10" font-family="monospace" text-anchor="middle">{nodes.cc.digest.hash.slice(0, 12)}…</text>
      <text x="100" y="92" fill="#94a3b8" font-size="9.5" text-anchor="middle">{nodes.cc.digest.sizeBytes} B · {nodes.cc.changed ? 'REHASHED' : 'CACHED'}</text>
    </g>

    <!-- L1: fixed_point.h -->
    <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="fixed_point.h" onclick={() => (selectedNodeId = 'h')} onkeydown={activateOnKey(() => (selectedNodeId = 'h'))}>
      <rect x="15" y="116" width="170" height="62" rx="5" fill={fill(false)} stroke={stroke(false)} stroke-width={selectedNodeId === 'h' ? '2.8' : '1.8'} />
      <text x="100" y="137" fill="#fff" font-size="11.5" font-weight="600" text-anchor="middle">fixed_point.h</text>
      <text x="100" y="155" fill="#3fb950" font-size="10" font-family="monospace" text-anchor="middle">{nodes.h.digest.hash.slice(0, 12)}…</text>
      <text x="100" y="170" fill="#94a3b8" font-size="9.5" text-anchor="middle">{nodes.h.digest.sizeBytes} B · UNTOUCHED</text>
    </g>

    <!-- L2: Dir(math) -->
    <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Dir(&quot;math&quot;) [sorted]" onclick={() => (selectedNodeId = 'mathDir')} onkeydown={activateOnKey(() => (selectedNodeId = 'mathDir'))}>
      <rect x="220" y="72" width="175" height="66" rx="5" fill={fill(nodes.mathDir.changed)} stroke={stroke(nodes.mathDir.changed)} stroke-width={selectedNodeId === 'mathDir' ? '2.8' : '1.8'} />
      <text x="307" y="94" fill="#fff" font-size="11.5" font-weight="600" text-anchor="middle">Dir("math") [sorted]</text>
      <text x="307" y="112" fill={stroke(nodes.mathDir.changed)} font-size="10" font-family="monospace" text-anchor="middle">{nodes.mathDir.digest.hash.slice(0, 12)}…</text>
      <text x="307" y="128" fill="#94a3b8" font-size="9.5" text-anchor="middle">{nodes.mathDir.digest.sizeBytes} B</text>
    </g>

    <!-- L2: Dir(toolchain) -->
    <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Dir(&quot;toolchain&quot;)" onclick={() => (selectedNodeId = 'tc')} onkeydown={activateOnKey(() => (selectedNodeId = 'tc'))}>
      <rect x="220" y="195" width="175" height="66" rx="5" fill={fill(false)} stroke={stroke(false)} stroke-width={selectedNodeId === 'tc' ? '2.8' : '1.8'} />
      <text x="307" y="217" fill="#fff" font-size="11.5" font-weight="600" text-anchor="middle">Dir("toolchain")</text>
      <text x="307" y="235" fill="#3fb950" font-size="10" font-family="monospace" text-anchor="middle">{nodes.tc.digest.hash.slice(0, 12)}…</text>
      <text x="307" y="251" fill="#94a3b8" font-size="9.5" text-anchor="middle">500MB subtree · 0 B upload</text>
    </g>

    <!-- L3: Input Root -->
    <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="D_input_root" onclick={() => (selectedNodeId = 'rootDir')} onkeydown={activateOnKey(() => (selectedNodeId = 'rootDir'))}>
      <rect x="435" y="72" width="185" height="68" rx="6" fill={fill(nodes.rootDir.changed)} stroke={stroke(nodes.rootDir.changed)} stroke-width={selectedNodeId === 'rootDir' ? '2.8' : '2'} />
      <text x="527" y="95" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">D_input_root</text>
      <text x="527" y="113" fill={stroke(nodes.rootDir.changed)} font-size="10" font-family="monospace" text-anchor="middle">{nodes.rootDir.digest.hash.slice(0, 14)}…</text>
      <text x="527" y="129" fill="#94a3b8" font-size="9.5" text-anchor="middle">Merkle Root ({nodes.rootDir.digest.sizeBytes} B)</text>
    </g>

    <!-- L3: Command Digest -->
    <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="D_cmd (Command)" onclick={() => (selectedNodeId = 'cmd')} onkeydown={activateOnKey(() => (selectedNodeId = 'cmd'))}>
      <rect x="435" y="192" width="185" height="72" rx="6" fill={fill(nodes.cmd.changed)} stroke={stroke(nodes.cmd.changed)} stroke-width={selectedNodeId === 'cmd' ? '2.8' : '2'} />
      <text x="527" y="214" fill="#fff" font-size="12" font-weight="600" text-anchor="middle">D_cmd (Command)</text>
      <text x="527" y="232" fill={stroke(nodes.cmd.changed)} font-size="10" font-family="monospace" text-anchor="middle">{nodes.cmd.digest.hash.slice(0, 14)}…</text>
      <text x="527" y="249" fill="#94a3b8" font-size="9.5" text-anchor="middle">{optFlag} · {platformArch}</text>
    </g>

    <!-- L4: Final Action Digest -->
    <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="D_action (CppCompile)" onclick={() => (selectedNodeId = 'action')} onkeydown={activateOnKey(() => (selectedNodeId = 'action'))}>
      <rect x="665" y="102" width="200" height="82" rx="6" fill={fill(nodes.action.changed)} stroke={stroke(nodes.action.changed)} stroke-width={selectedNodeId === 'action' ? '3' : '2.2'} />
      <text x="765" y="124" fill="#cbd5e1" font-size="10" font-family="monospace" text-anchor="middle">ACTION CACHE KEY</text>
      <text x="765" y="143" fill="#fff" font-size="12.5" font-weight="700" text-anchor="middle">D_action (CppCompile)</text>
      <text x="765" y="161" fill={stroke(nodes.action.changed)} font-size="10.5" font-family="monospace" text-anchor="middle">{nodes.action.digest.hash.slice(0, 16)}…</text>
      <text x="765" y="177" fill={stroke(nodes.action.changed)} font-size="9.5" font-family="monospace" text-anchor="middle">{compileHit ? 'AC HIT (SKIPPED)' : 'AC MISS (RUNS)'}</text>
    </g>

    <!-- Downstream CppLink -->
    <g class="svg-clickable svg-focus" role="button" tabindex="0" aria-label="Downstream CppLink" onclick={() => (selectedNodeId = 'link')} onkeydown={activateOnKey(() => (selectedNodeId = 'link'))}>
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
<div class="mb-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
  <div class="mb-3.5 rounded-md border border-border bg-card px-3.5 py-3 text-card-foreground">
    <div class="mb-2 font-mono text-[11px] uppercase tracking-wide text-muted-foreground">Live Input Controls (Edit Anything to Watch SHA-256 Cascade)</div>
    <div class="mb-2">
      <label for="hash-source-code" class="mb-1 block text-[11.5px] text-muted-foreground">math/fixed_point.cc</label>
      <Textarea id="hash-source-code" class="resize-y font-mono text-[11.5px]" rows={3} bind:value={sourceCode} />
    </div>

    <div class="mb-2">
      <label for="hash-path-env" class="mb-1 block text-[11.5px] text-muted-foreground">PATH Environment Variable (try leaking /Users/dev)</label>
      <Input id="hash-path-env" class="font-mono text-[11.5px]" type="text" bind:value={pathEnv} />
    </div>

    <div class="flex gap-2 flex-wrap mt-2">
      <Button type="button" onclick={() => (optFlag = '-O2')} size="xs" variant={optFlag === '-O2' ? 'default' : 'outline'}>Flag: -O2</Button>
      <Button type="button" onclick={() => (optFlag = '-O3')} size="xs" variant={optFlag === '-O3' ? 'default' : 'outline'}>Flag: -O3</Button>
      <Button type="button" onclick={() => (platformArch = 'linux-x86_64')} size="xs" variant={platformArch === 'linux-x86_64' ? 'default' : 'outline'}>linux-x86_64</Button>
      <Button type="button" onclick={() => (platformArch = 'darwin-arm64')} size="xs" variant={platformArch === 'darwin-arm64' ? 'default' : 'outline'}>darwin-arm64</Button>
    </div>
  </div>

  <div class="mb-3.5 rounded-md border border-border bg-card px-3.5 py-3 text-card-foreground">
    <div class="flex justify-between items-center mb-1.5">
      <div class="font-mono text-[11px] uppercase tracking-wide text-muted-foreground m-0">Canonical Payload Fed Into SHA-256: {activeNode.label}</div>
      <Badge variant="outline" class={activeNode.changed ? 'rounded-[3px] font-mono text-[10.5px] uppercase border-red-500/45 bg-red-500/15 text-red-400' : 'rounded-[3px] font-mono text-[10.5px] uppercase border-emerald-500/45 bg-emerald-500/15 text-emerald-400'}>{activeNode.layer}</Badge>
    </div>
    <CodeBlock
      variant={activeNode.changed ? 'bad' : 'good'}
      filename={`SHA256 = ${activeNode.digest.hash} (${activeNode.digest.sizeBytes} B)`}
      code={activeNode.payload}
    />
    <div class="flex gap-1.5 mt-2">
      <Button type="button" onclick={() => (showLookupDetails = 'reapi')} size="xs" variant={showLookupDetails === 'reapi' ? 'default' : 'outline'}>
        Remote/Disk Lookup (AC + CAS)
      </Button>
      <Button type="button" onclick={() => (showLookupDetails = 'local')} size="xs" variant={showLookupDetails === 'local' ? 'default' : 'outline'}>
        Local Fast Path (ActionKeyCacher)
      </Button>
    </div>
    <div class="text-[12px] text-muted-foreground mt-2">
      {#if showLookupDetails === 'reapi'}
        <strong>Two-Step Verified Lookup:</strong> (1) <code>GetActionResult(D_action)</code> fetches metadata in O(1); (2) <code>FindMissingBlobs</code> verifies every referenced output digest still exists in CAS. If any CAS blob was evicted by LRU, Bazel downgrades it to a <strong>Cache Miss</strong>.
      {:else}
        <strong>Local Workspace Fast Path:</strong> Inside <code>output_base</code>, Bazel skips building full Merkle protos. It checks <code>lstat(mtime, size, inode)</code> via Skyframe <code>FileStateValue</code> and streams <code>(action_key, argv, env, input_digests)</code> into a flat local <code>Fingerprint</code> in microseconds.
      {/if}
    </div>
  </div>
</div>
