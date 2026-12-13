/** A gap is anchored to the source, not a line number that drifts after an edit. */
export function syntaxGap(code: string, answer: string): { masked: string; line: number } {
  const start = code.indexOf(answer);
  if (!answer || start < 0 || code.lastIndexOf(answer) !== start) {
    throw new Error(`Syntax exercise needs exactly one occurrence of "${answer}"`);
  }
  return {
    masked: code.slice(0, start) + '____' + code.slice(start + answer.length),
    line: code.slice(0, start).split('\n').length
  };
}

export function matchesSyntax(input: string, answer: string, filename: string): boolean {
  if (input.trim() === answer.trim()) return true;
  if (!/(?:BUILD\.bazel|MODULE\.bazel|\.bzl)\b/.test(filename) || /^(?:\/\/|:|@|--)/.test(answer)) return false;
  // Compare the tokens of the short Starlark fragments, not evaluated code. Keep
  // string contents and identifier boundaries intact; ignore spacing and quote style.
  const tokens = (s: string) => (s.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[a-zA-Z0-9_]+|[^\s]/g) ?? [])
    .map(t => /^['"]/.test(t) && t.length >= 2 ? `"${t.slice(1, -1)}"` : t);
  const actual = tokens(input);
  const expected = tokens(answer);
  return actual.length === expected.length && actual.every((t, i) => t === expected[i]);
}
