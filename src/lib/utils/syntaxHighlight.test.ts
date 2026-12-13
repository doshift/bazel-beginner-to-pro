import { describe, expect, it } from 'vitest';
import { tokenizeCode, tokenizeLine } from './syntaxHighlight';

describe('syntaxHighlight', () => {
  it('round-trips arbitrary code without dropping a single character', () => {
    const sample = `# Comment with https://bazel.build
load("@rules_cc//cc:defs.bzl", "cc_library")

cc_library(
    name = "alert_daemon",
    hdrs = ["alert_daemon.h"],
    deps = ["//ivi/ipc:event_bus", ":local_helper"],
    linkstatic = True,
    copts = ["-O2"],
)
// C++ comment after URL check grpcs://cache.corp:443
bazel test //ivi/daemons/alert_daemon:all --config=embedded --disk_cache=~/.cache/bazel`;

    const lines = tokenizeCode(sample, 'BUILD.bazel');
    const reconstructed = lines.map((toks) => toks.map((t) => t.text).join('')).join('\n');
    expect(reconstructed).toBe(sample);
  });

  it('highlights Bazel labels inside quotes and CLI commands as label tokens', () => {
    const lineTokens = tokenizeLine('deps = ["//ivi/hal:sensor_bridge", "@platforms//os:none", ":priv"]');
    const labels = lineTokens.filter((t) => t.kind === 'label').map((t) => t.text);
    expect(labels).toEqual(['"//ivi/hal:sensor_bridge"', '"@platforms//os:none"', '":priv"']);

    const cliTokens = tokenizeLine('bazel build //ivi/image:ivi_demo --config=embedded', 'shell');
    expect(cliTokens.some((t) => t.kind === 'label' && t.text === '//ivi/image:ivi_demo')).toBe(true);
    expect(cliTokens.some((t) => t.kind === 'flag' && t.text === '--config=embedded')).toBe(true);
    expect(cliTokens.some((t) => t.kind === 'keyword' && t.text === 'bazel')).toBe(true);
  });

  it('highlights hash comments and keeps escaped quotes intact', () => {
    const toks = tokenizeLine('msg = "hello \\"world\\"" # trailing note');
    expect(toks.map((t) => t.text).join('')).toBe('msg = "hello \\"world\\"" # trailing note');
    expect(toks.some((t) => t.kind === 'string' && t.text === '"hello \\"world\\""')).toBe(true);
    expect(toks.some((t) => t.kind === 'comment' && t.text === '# trailing note')).toBe(true);
  });
});
