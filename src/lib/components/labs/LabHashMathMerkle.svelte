<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import { Input } from '#lib/components/ui/input/index.js';
  import { Textarea } from '#lib/components/ui/textarea/index.js';
  import { Badge } from '#lib/components/ui/badge/index.js';
  import { hammingDistanceHex, type Digest } from '#lib/utils/sha256';
  import FlowDiagram from '#lib/components/diagram/FlowDiagram.svelte';
  import {
    BASELINE_ARCH,
    BASELINE_OPT,
    BASELINE_PATH,
    BASELINE_SRC,
    computeTree,
    merkleSpec
  } from '#lib/diagrams/merkle';
  import CodeBlock from '#lib/components/CodeBlock.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';

  interface MerkleNode {
    id: string;
    label: string;
    layer: string;
    digest: Digest;
    payload: string;
    changed: boolean;
  }

  let sourceCode = $state<string>(BASELINE_SRC);
  let optFlag = $state<'-O2' | '-O3'>(BASELINE_OPT);
  let pathEnv = $state<string>(BASELINE_PATH);
  let platformArch = $state<'linux-x86_64' | 'darwin-arm64'>(BASELINE_ARCH);
  let selectedNodeId = $state<string>('action');
  let showLookupDetails = $state<'reapi' | 'local'>('reapi');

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
</script>

<p class="mb-3 text-sm"><GlossaryText text="To see every input at once, this simulator uses a tiny math helper in place of alert_daemon. The SHA-256 digests are real; the compiler output and serialized messages are simplified. Changing -O2 to -O3 here models the same change you can inspect with aquery above." /></p>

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
        Single input difference scrambled ~50% of <GlossaryText text="Action Digest" /> bits → <strong>Compile &amp; Link MISS</strong> (unchanged <code>toolchain/</code> subtree NOT re-uploaded).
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

  <FlowDiagram
    spec={merkleSpec({ nodes, optFlag, platformArch, compileHit, linkHit, earlyCutoffTriggered })}
    selectedId={selectedNodeId}
    onSelect={(id) => (selectedNodeId = id)}
    height={460}
  />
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
        <GlossaryText text="Two-Step Verified Lookup: (1) GetActionResult(D_action) fetches metadata in O(1); (2) FindMissingBlobs verifies every referenced output digest still exists in CAS. If any CAS blob was evicted by LRU, Bazel downgrades it to a Cache Miss." />
      {:else}
        <GlossaryText text="Local Workspace Fast Path: Inside output_base, Bazel skips building full Merkle protos. It checks lstat(mtime, size, inode) via Skyframe FileStateValue and streams (action_key, argv, env, input_digests) into a flat local Fingerprint in microseconds." />
      {/if}
    </div>
  </div>
</div>
