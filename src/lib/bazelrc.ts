import type { BazelrcOptions } from '#lib/types/bazel';

export function generateBazelrc(opts: BazelrcOptions): string {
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
}
