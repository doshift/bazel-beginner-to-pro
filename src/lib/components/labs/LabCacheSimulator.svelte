<script lang="ts">
  import { Button } from '#lib/components/ui/button/index.js';
  import FlowDiagram from '#lib/components/diagram/FlowDiagram.svelte';
  import GlossaryText from '#lib/components/GlossaryText.svelte';
  import { cacheLookupSpec } from '#lib/diagrams/cache';
  type Role = 'dev' | 'ci';
  type Outcome = 'ws_hit' | 'disk_hit' | 'remote_hit' | 'full_miss' | 'vpn_offline';

  let role = $state<Role>('dev');
  let outcome = $state<Outcome>('remote_hit');
  let bwob = $state<boolean>(true);

  const flow = $derived.by(() => {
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

    let headline = '';
    let detail = '';

    if (outcome === 'ws_hit') {
      headline = 'Step 1 · Workspace Output Base HIT (~0.1s)';
      detail = 'bazel-out/ already matches the exact action digest. Zero disk copy, zero network call, zero compilation.';
    } else if (outcome === 'disk_hit') {
      headline = 'Step 2 · Local --disk_cache HIT (~0.8s)';
      detail = 'Workspace missed (e.g., after git checkout or bazel clean), but SSD --disk_cache matched the Action Digest -> instant hardlink/copy with zero network traffic.';
    } else if (outcome === 'remote_hit') {
      headline = bwob
        ? 'Step 3 · Remote Cache HIT + BwoB (~2s, minimal bandwidth)'
        : 'Step 3 · Remote Cache HIT (Full Download)';
      detail = bwob
        ? 'Remote AC returned ActionResult. With --remote_download_toplevel (BwoB), Bazel keeps intermediate .o/.a blobs remote and fetches ONLY the final top-level binary!'
        : 'Remote AC returned ActionResult. Without BwoB, Bazel downloads every intermediate .o/.a blob from remote CAS over VPN.';
    } else if (outcome === 'vpn_offline') {
      headline = 'Graceful Offline Fallback -> Local Rebuild + Disk Write';
      detail = 'Remote endpoint timed out (--remote_timeout=10s) or --config=offline was used. Bazel logs a warning, builds locally, and saves outputs into --disk_cache.';
    } else {
      headline = role === 'dev'
        ? 'Step 4 · Full Miss -> Local Rebuild -> Write --disk_cache ONLY'
        : 'Step 4 · Full Miss -> CI Rebuild -> Async Upload to Remote AC + CAS';
      detail = role === 'dev'
        ? 'Dev has --remote_upload_local_results=false: Bazel compiles locally and caches to SSD --disk_cache, while blocking uploads to shared remote cache to prevent cache poisoning.'
        : 'CI runs --config=ci (--remote_upload_local_results=true): Bazel uploads output blobs to CAS and registers the Action Digest in remote AC so every developer gets a HIT next time.';
    }

    return { ws, disk, remote, rebuild, writeDisk, writeRemote, headline, detail };
  });
</script>

<div class="mb-4 rounded-md border border-border bg-background p-3.5">
  <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
    <div class="flex gap-[5px] flex-wrap">
      <Button type="button" onclick={() => (outcome = 'ws_hit')} size="xs" variant={outcome === 'ws_hit' ? 'default' : 'outline'}>Workspace Hit</Button>
      <Button type="button" onclick={() => (outcome = 'disk_hit')} size="xs" variant={outcome === 'disk_hit' ? 'default' : 'outline'}>Disk Cache Hit</Button>
      <Button type="button" onclick={() => (outcome = 'remote_hit')} size="xs" variant={outcome === 'remote_hit' ? 'default' : 'outline'}>Remote Hit</Button>
      <Button type="button" onclick={() => (outcome = 'full_miss')} size="xs" variant={outcome === 'full_miss' ? 'default' : 'outline'}>Full Miss (Rebuild)</Button>
      <Button type="button" onclick={() => (outcome = 'vpn_offline')} size="xs" variant={outcome === 'vpn_offline' ? 'default' : 'outline'}>VPN Offline</Button>
    </div>

    <div class="flex gap-1.5 items-center">
      <Button type="button" onclick={() => (role = 'dev')} size="sm" variant={role === 'dev' ? 'default' : 'outline'}>Dev (Read-Only Remote)</Button>
      <Button type="button" onclick={() => (role = 'ci')} size="sm" variant="outline" class={role === 'ci' ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 hover:text-emerald-300 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25' : ''}>CI (Trusted Writer)</Button>
      <Button type="button" onclick={() => (bwob = !bwob)} size="xs" variant={bwob ? 'default' : 'outline'}>BwoB: {bwob ? 'ON' : 'OFF'}</Button>
    </div>
  </div>

  <FlowDiagram spec={cacheLookupSpec({ role, bwob, ...flow })} height={460} />

  <div class="mt-2 flex flex-wrap gap-3 font-mono text-[11px] text-muted-foreground">
    <span><span class="mr-1 inline-block size-2 rounded-full bg-[#3fb950]"></span>Cache HIT / Allowed Write</span>
    <span><span class="mr-1 inline-block size-2 rounded-full bg-[#e3b341]"></span>Cache MISS / Local Rebuild</span>
    <span><span class="mr-1 inline-block size-2 rounded-full bg-[#f85149]"></span>Offline / Upload Blocked</span>
    <span><span class="mr-1 inline-block size-2 rounded-full bg-[#94a3b8]"></span>Skipped Tier</span>
  </div>

  <div class="mt-3 rounded border border-l-[3px] border-border border-l-primary bg-card px-3.5 py-3">
    <div class="font-semibold mb-1">{flow.headline}</div>
    <div class="text-muted-foreground text-[13px]"><GlossaryText text={flow.detail} /></div>
  </div>
</div>
