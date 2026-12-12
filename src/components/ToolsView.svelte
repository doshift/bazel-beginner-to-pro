<script lang="ts">
  import { DIAGNOSTICS } from '../data/whiteboard';
  import type { BazelrcOptions } from '../types/bazel';
  import CodeBlockView from './CodeBlockView.svelte';

  let subTab = $state<'bazelrc' | 'diagnostics'>('bazelrc');

  let opts = $state<BazelrcOptions>({
    enableDiskCache: true,
    diskCacheMaxSizeGb: 20,
    enableRemoteCache: true,
    remoteEndpoint: 'grpcs://bazel-cache.internal.corp',
    readOnlyDevs: true,
    enableBwob: true,
    strictHermetic: true,
    enableExecLog: false,
    enableBes: true
  });

  const generated = $derived.by(() => {
    const lines = ['# Production Team .bazelrc'];
    if (opts.strictHermetic) {
      lines.push('', '# Hermeticity & Determinism');
      lines.push('common --incompatible_strict_action_env');
      lines.push('build --sandbox_default_allow_network=false');
      lines.push('build --copt=-ffile-prefix-map=.=.');
      lines.push('build --copt=-Werror=date-time');
    }
    if (opts.enableDiskCache) {
      lines.push('', '# Tier 1: Local Disk Cache (R/W for branch switching)');
      lines.push('build --disk_cache=~/.cache/bazel-disk');
      lines.push(`build --disk_cache_gc_max_size=${opts.diskCacheMaxSizeGb}G`);
      lines.push('build --disk_cache_gc_max_age=14d');
    }
    if (opts.enableRemoteCache) {
      lines.push('', '# Tier 2: Remote Cache Fallback');
      lines.push(`build --remote_cache=${opts.remoteEndpoint}`);
      lines.push('build --remote_cache_compression');
      lines.push('build --remote_timeout=10s');
      if (opts.enableBwob) lines.push('build --remote_download_toplevel');
      if (opts.readOnlyDevs) {
        lines.push('build --remote_upload_local_results=false');
        lines.push('build:ci --remote_upload_local_results=true');
        lines.push('build:ci --experimental_remote_cache_async');
      }
      lines.push('build:offline --remote_cache=');
    }
    if (opts.enableBes) {
      lines.push('', '# Observability (BEP)');
      lines.push('build:ci --bes_backend=grpcs://bes.internal.corp');
    }
    if (opts.enableExecLog) {
      lines.push('', '# Cache Miss Diffing');
      lines.push('build:debug-cache --execution_log_compact_file=exec.binpb');
    }
    lines.push('', 'test --test_output=errors', 'try-import %workspace%/user.bazelrc');
    return lines.join('\n');
  });
</script>

<div class="editor-pane">
  <div class="pane-header">
    <div>
      <h1>.bazelrc Builder & Rapid Triage Playbooks</h1>
      <p class="pane-summary">Generate a production combined-cache config or scan visual triage cards.</p>
    </div>
    <div style="display:flex; gap:6px;">
      <button type="button" class="btn {subTab === 'bazelrc' ? 'btn-primary' : ''}" onclick={() => (subTab = 'bazelrc')}>.bazelrc Builder</button>
      <button type="button" class="btn {subTab === 'diagnostics' ? 'btn-primary' : ''}" onclick={() => (subTab = 'diagnostics')}>Triage Playbooks</button>
    </div>
  </div>

  {#if subTab === 'bazelrc'}
    <div class="two-col">
      <div class="box">
        <div class="box-title">Toggle Architectural Guardrails</div>
        <label class="toggle-row">
          <span>Strict Hermeticity & Determinism</span>
          <input type="checkbox" bind:checked={opts.strictHermetic} />
        </label>
        <label class="toggle-row">
          <span>Local Disk Cache (--disk_cache)</span>
          <input type="checkbox" bind:checked={opts.enableDiskCache} />
        </label>
        {#if opts.enableDiskCache}
          <div class="toggle-row">
            <span>Disk Cache Max Size: {opts.diskCacheMaxSizeGb} GB</span>
            <input type="range" min="5" max="100" step="5" bind:value={opts.diskCacheMaxSizeGb} />
          </div>
        {/if}
        <label class="toggle-row">
          <span>Remote Cache Fallback</span>
          <input type="checkbox" bind:checked={opts.enableRemoteCache} />
        </label>
        {#if opts.enableRemoteCache}
          <label class="toggle-row">
            <span>Read-Only Devs / CI Trusted Writer</span>
            <input type="checkbox" bind:checked={opts.readOnlyDevs} />
          </label>
          <label class="toggle-row">
            <span>Build without the Bytes (BwoB)</span>
            <input type="checkbox" bind:checked={opts.enableBwob} />
          </label>
        {/if}
        <label class="toggle-row">
          <span>BES Observability (CI)</span>
          <input type="checkbox" bind:checked={opts.enableBes} />
        </label>
        <label class="toggle-row" style="border-bottom:none;">
          <span>Cache-Miss Execution Log Profile</span>
          <input type="checkbox" bind:checked={opts.enableExecLog} />
        </label>
      </div>
      <CodeBlockView variant="good" filename=".bazelrc" code={generated} />
    </div>
  {:else}
    <div class="two-col">
      {#each DIAGNOSTICS as d}
        <div class="box">
          <span class="badge badge-warn">{d.area}</span>
          <h2 style="font-size:14px; margin:8px 0 4px;">{d.symptom}</h2>
          <div style="font-size:12.5px; color:var(--text-secondary); margin-bottom:8px;">
            <strong>Cause:</strong> {d.cause}
          </div>
          <CodeBlockView filename="triage.sh" code={d.cmd} />
          <div style="font-size:12.5px; color:var(--good);">
            <strong>Fix:</strong> {d.fix}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
