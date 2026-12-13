import { describe, expect, it } from 'vitest';
import { matchesSyntax, syntaxGap } from './syntaxPractice';

describe('syntax practice', () => {
  it('masks only the intended fragment and identifies its displayed line', () => {
    expect(syntaxGap('cc_test(\n    deps = [":router"],\n)', ':router')).toEqual({
      masked: 'cc_test(\n    deps = ["____"],\n)', line: 2
    });
    for (const [source, answer] of [['one', ''], ['one', 'two'], ['one one', 'one'], ['aaa', 'aa']]) {
      expect(() => syntaxGap(source, answer)).toThrow('exactly one');
    }
  });

  it('accepts equivalent Starlark quoting and spacing, not different strings or identifiers', () => {
    const answer = 'deps = ["//ivi/hal:sensor_bridge"]';
    const matches = (input: string) => matchesSyntax(input, answer, 'ivi/daemons/alert_daemon/BUILD.bazel (excerpt)');
    expect(matches("  deps=['//ivi/hal:sensor_bridge'] ")).toBe(true);
    for (const input of ['de ps = ["//ivi/hal:sensor_bridge"]', 'deps = ["//ivi/hal:sensor_ bridge"]',
      'deps = ["//ivi/hal:Sensor_Bridge"]', 'deps = [//ivi/hal:sensor_bridge]', answer + ',']) {
      expect(matches(input)).toBe(false);
    }
  });

  it('treats a bare label, flag or shell command as literal syntax', () => {
    expect(matchesSyntax(' //pkg:target ', '//pkg:target', 'BUILD.bazel')).toBe(true);
    expect(matchesSyntax('//pkg :target', '//pkg:target', 'BUILD.bazel')).toBe(false);
    expect(matchesSyntax('--platforms =//p:sim', '--platforms=//p:sim', 'platforms/BUILD.bazel')).toBe(false);
    expect(matchesSyntax('bazel test //pkg :test', 'bazel test //pkg:test', 'shell')).toBe(false);
  });
});
