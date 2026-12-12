import { describe, expect, it } from 'vitest';
import { generateBazelrc } from './bazelrc';
import type { BazelrcOptions } from '#lib/types/bazel';

const defaults: BazelrcOptions = {
  enableDiskCache: true,
  diskCacheMaxSizeGb: 20,
  enableRemoteCache: true,
  remoteEndpoint: 'grpcs://bazel-cache.internal.corp',
  readOnlyDevs: true,
  enableBwob: true,
  strictHermetic: true,
  enableExecLog: false,
  enableBes: true,
};

describe('generateBazelrc', () => {
  it('default options include disk cache GC size and BwoB', () => {
    const out = generateBazelrc(defaults);
    expect(out).toContain('--disk_cache_gc_max_size=20G');
    expect(out).toContain('--remote_download_toplevel');
    expect(out.startsWith('# Production Team .bazelrc')).toBe(true);
  });
  it('without remote cache there is no remote_cache line', () => {
    const out = generateBazelrc({ ...defaults, enableRemoteCache: false });
    expect(out).not.toContain('--remote_cache');
  });
  it('read-only devs adds CI upload', () => {
    expect(generateBazelrc(defaults)).toContain('build:ci --remote_upload_local_results=true');
    expect(generateBazelrc({ ...defaults, readOnlyDevs: false })).not.toContain('build:ci --remote_upload_local_results=true');
  });
  it('exec log adds the debug-cache profile', () => {
    expect(generateBazelrc({ ...defaults, enableExecLog: true })).toContain('build:debug-cache --execution_log_compact_file=exec.binpb');
  });
});
