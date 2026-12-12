<script lang="ts">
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

  function boxStroke(status: string): string {
    if (status === 'HIT') return '#3fb950';
    if (status === 'MISS') return '#e3b341';
    if (status === 'OFFLINE') return '#f85149';
    return '#3b4252';
  }
</script>

<div class="diagram-stage">
  <div class="diagram-toolbar">
    <div style="display:flex; gap:5px; flex-wrap:wrap;">
      <button type="button" class="chip {outcome === 'ws_hit' ? 'active' : ''}" onclick={() => (outcome = 'ws_hit')}>Workspace Hit</button>
      <button type="button" class="chip {outcome === 'disk_hit' ? 'active' : ''}" onclick={() => (outcome = 'disk_hit')}>Disk Cache Hit</button>
      <button type="button" class="chip {outcome === 'remote_hit' ? 'active' : ''}" onclick={() => (outcome = 'remote_hit')}>Remote Hit</button>
      <button type="button" class="chip {outcome === 'full_miss' ? 'active' : ''}" onclick={() => (outcome = 'full_miss')}>Full Miss (Rebuild)</button>
      <button type="button" class="chip {outcome === 'vpn_offline' ? 'active' : ''}" onclick={() => (outcome = 'vpn_offline')}>VPN Offline</button>
    </div>

    <div style="display:flex; gap:6px; align-items:center;">
      <button type="button" class="btn {role === 'dev' ? 'btn-primary' : ''}" onclick={() => (role = 'dev')}>Dev (Read-Only Remote)</button>
      <button type="button" class="btn {role === 'ci' ? 'btn-good' : ''}" onclick={() => (role = 'ci')}>CI (Trusted Writer)</button>
      <button type="button" class="chip {bwob ? 'active' : ''}" onclick={() => (bwob = !bwob)}>BwoB: {bwob ? 'ON' : 'OFF'}</button>
    </div>
  </div>

  <svg viewBox="0 0 860 300" class="diagram-svg" role="img" aria-label="Combined Cache Lookup Decision Tree">
    <!-- Action Digest Pill -->
    <rect x="20" y="18" width="820" height="36" rx="5" fill="#1b1f26" stroke="#4c9aff" />
    <text x="430" y="40" fill="#4c9aff" font-size="11.5" font-family="monospace" text-anchor="middle">
      ACTION DIGEST = SHA256(Input Merkle Tree + Command Line + Strict Env Vars + Platform Config)
    </text>

    <!-- 4 Stages -->
    <!-- 1. Workspace -->
    <rect x="20" y="90" width="175" height="104" rx="6" fill={flow.ws === 'HIT' ? 'rgba(63,185,80,0.16)' : '#1d222b'} stroke={boxStroke(flow.ws)} stroke-width="2.2" />
    <text x="107" y="116" fill="#94a3b8" font-size="10" font-family="monospace" text-anchor="middle">TIER 1 · LOCAL</text>
    <text x="107" y="138" fill="#fff" font-size="13" font-weight="600" text-anchor="middle">bazel-out/</text>
    <text x="107" y="158" fill="#94a3b8" font-size="10" text-anchor="middle">Wiped by bazel clean</text>
    <text x="107" y="180" fill={boxStroke(flow.ws)} font-size="11" font-family="monospace" font-weight="700" text-anchor="middle">{flow.ws}</text>

    <!-- 2. Disk Cache -->
    <rect x="235" y="90" width="180" height="104" rx="6" fill={flow.disk === 'HIT' ? 'rgba(63,185,80,0.16)' : '#1d222b'} stroke={boxStroke(flow.disk)} stroke-width="2.2" />
    <text x="325" y="116" fill="#94a3b8" font-size="10" font-family="monospace" text-anchor="middle">TIER 2 · SSD (R/W)</text>
    <text x="325" y="138" fill="#fff" font-size="13" font-weight="600" text-anchor="middle">--disk_cache</text>
    <text x="325" y="158" fill="#94a3b8" font-size="10" text-anchor="middle">AC + CAS · Branch switches</text>
    <text x="325" y="180" fill={boxStroke(flow.disk)} font-size="11" font-family="monospace" font-weight="700" text-anchor="middle">{flow.disk}</text>

    <!-- 3. Remote Cache -->
    <rect x="455" y="90" width="185" height="104" rx="6" fill={flow.remote === 'HIT' ? 'rgba(63,185,80,0.16)' : flow.remote === 'OFFLINE' ? 'rgba(248,81,73,0.15)' : '#1d222b'} stroke={boxStroke(flow.remote)} stroke-width="2.2" />
    <text x="547" y="116" fill="#94a3b8" font-size="10" font-family="monospace" text-anchor="middle">TIER 3 · SHARED gRPC</text>
    <text x="547" y="138" fill="#fff" font-size="13" font-weight="600" text-anchor="middle">--remote_cache</text>
    <text x="547" y="158" fill="#94a3b8" font-size="10" text-anchor="middle">{bwob ? 'BwoB: Top-level only' : 'Downloads all blobs'}</text>
    <text x="547" y="180" fill={boxStroke(flow.remote)} font-size="11" font-family="monospace" font-weight="700" text-anchor="middle">{flow.remote}</text>

    <!-- 4. Local Rebuild -->
    <rect x="680" y="90" width="160" height="104" rx="6" fill={flow.rebuild ? 'rgba(227,179,65,0.18)' : '#1a1e25'} stroke={flow.rebuild ? '#e3b341' : '#334155'} stroke-width="2.2" />
    <text x="760" y="116" fill="#94a3b8" font-size="10" font-family="monospace" text-anchor="middle">TIER 4 · COMPUTE</text>
    <text x="760" y="138" fill="#fff" font-size="13" font-weight="600" text-anchor="middle">Execute Action</text>
    <text x="760" y="158" fill="#94a3b8" font-size="10" text-anchor="middle">Sandboxed compile</text>
    <text x="760" y="180" fill={flow.rebuild ? '#e3b341' : '#64748b'} font-size="11" font-family="monospace" font-weight="700" text-anchor="middle">{flow.rebuild ? 'RUNNING' : 'SKIPPED'}</text>

    <!-- Forward Arrows -->
    <line x1="195" y1="142" x2="235" y2="142" stroke={flow.ws === 'MISS' ? '#e3b341' : '#334155'} stroke-width="2.2" />
    <line x1="415" y1="142" x2="455" y2="142" stroke={flow.disk === 'MISS' ? '#e3b341' : '#334155'} stroke-width="2.2" />
    <line x1="640" y1="142" x2="680" y2="142" stroke={flow.rebuild ? '#e3b341' : '#334155'} stroke-width="2.2" />

    <!-- Write-Back Lane -->
    <rect x="20" y="226" width="820" height="56" rx="6" fill="#181c23" stroke="#2f3542" />
    <text x="36" y="250" fill="#94a3b8" font-size="11" font-family="monospace">WRITE-BACK POLICY ({role.toUpperCase()}):</text>
    <text x="36" y="270" fill={flow.writeDisk ? '#3fb950' : '#64748b'} font-size="11.5">
      {flow.writeDisk ? '✓ Writes outputs to local --disk_cache' : '· No local disk write needed'}
    </text>
    <text x="410" y="270" fill={flow.writeRemote ? '#3fb950' : role === 'dev' ? '#f85149' : '#64748b'} font-size="11.5">
      {flow.writeRemote
        ? '✓ CI async uploads CAS blobs + AC digest to --remote_cache'
        : role === 'dev'
          ? '✕ Remote upload BLOCKED (--remote_upload_local_results=false)'
          : '· No remote upload triggered'}
    </text>
  </svg>

  <div class="inspector-bar">
    <div style="font-weight:600; margin-bottom:4px;">{flow.headline}</div>
    <div style="color:var(--text-secondary); font-size:13px;">{flow.detail}</div>
  </div>
</div>
