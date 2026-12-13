export type TokenKind = 'plain' | 'comment' | 'string' | 'label' | 'flag' | 'keyword' | 'func' | 'number';

export interface HighlightToken {
  text: string;
  kind: TokenKind;
}

const KEYWORDS = new Set([
  // Starlark / Python / Bazel
  'load', 'def', 'return', 'if', 'elif', 'else', 'for', 'in', 'not', 'and', 'or', 'pass',
  'True', 'False', 'None', 'rule', 'macro', 'aspect', 'provider', 'depset', 'select',
  'platform', 'constraint_setting', 'constraint_value', 'toolchain', 'register_toolchains',
  'cc_library', 'cc_binary', 'cc_test', 'cc_import', 'cc_shared_library', 'cc_static_library',
  'py_binary', 'py_library', 'py_test', 'genrule', 'genquery', 'filegroup', 'alias',
  'config_setting', 'package', 'package_group', 'exports_files', 'glob', 'module',
  'bazel_dep', 'use_extension', 'struct', 'attr', 'bool_flag', 'string_flag', 'label_flag',
  // C / C++
  'class', 'const', 'constexpr', 'auto', 'namespace', 'void', 'int', 'bool',
  'uint8_t', 'uint16_t', 'uint32_t', 'uint64_t', 'size_t', 'std', 'include', 'define',
  // Shell & Bazel CLI
  'bazel', 'bazelisk', 'build', 'test', 'run', 'query', 'cquery', 'aquery', 'clean',
  'mod', 'info', 'export', 'sudo', 'brew', 'apt', 'curl', 'docker', 'cd', 'cat', 'grep', 'make'
]);

const LABEL_RE = /^(@[A-Za-z0-9_.-]+)?\/\/[A-Za-z0-9_./:*-]*$|^:[A-Za-z0-9_.-]+$/;
const IDENT_START = /[A-Za-z_]/;
const IDENT_CHAR = /[A-Za-z0-9_]/;

function isWordBoundaryBefore(line: string, idx: number): boolean {
  if (idx === 0) return true;
  return !IDENT_CHAR.test(line[idx - 1]);
}

function classifyString(raw: string): TokenKind {
  if (raw.length < 2) return 'string';
  const inner = raw.slice(1, -1);
  return LABEL_RE.test(inner) ? 'label' : 'string';
}

const BAZEL_UNQUOTED_LABEL_RE =
  /^(@[A-Za-z0-9_.-]+)?\/\/(\.\.\.|:[A-Za-z0-9_.*-]+|[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)*(\/\.\.\.|:[A-Za-z0-9_.*-]+))$/;

function isSlashComment(line: string, i: number): boolean {
  if (line[i] !== '/' || line[i + 1] !== '/') return false;
  // Avoid treating URL schemes like "grpcs://" as comments
  if (i > 0 && line[i - 1] === ':') return false;
  if (i > 0 && !/\s/.test(line[i - 1])) return false;
  // Unquoted Bazel labels like //gateway/app:gateway_ecu or //... are labels, not comments
  let j = i;
  while (j < line.length && !/[\s)'"\],;]/.test(line[j])) j++;
  if (BAZEL_UNQUOTED_LABEL_RE.test(line.slice(i, j))) return false;
  return true;
}

export function tokenizeLine(line: string, filename = ''): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  const isShellOrRc =
    filename.includes('.bazelrc') ||
    filename.endsWith('.sh') ||
    filename.startsWith('shell') ||
    filename === 'triage.sh' ||
    filename === 'audit.sh';

  let i = 0;
  let plainStart = 0;

  const flushPlain = (end: number) => {
    if (end > plainStart) {
      tokens.push({ text: line.slice(plainStart, end), kind: 'plain' });
    }
    plainStart = end;
  };

  while (i < line.length) {
    const ch = line[i];

    // Line comments (# or C-style //)
    if (ch === '#' || isSlashComment(line, i)) {
      flushPlain(i);
      tokens.push({ text: line.slice(i), kind: 'comment' });
      return tokens;
    }

    // Quoted strings (and Bazel label strings)
    if (ch === '"' || ch === "'") {
      flushPlain(i);
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\' && j + 1 < line.length) {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      const raw = line.slice(i, j);
      tokens.push({ text: raw, kind: classifyString(raw) });
      i = j;
      plainStart = i;
      continue;
    }

    // CLI flags: --flag=val or -short_flag
    if (ch === '-' && (i === 0 || /[\s(]/.test(line[i - 1]))) {
      if (line[i + 1] === '-' && IDENT_START.test(line[i + 2] ?? '')) {
        flushPlain(i);
        let j = i + 2;
        while (j < line.length && /[A-Za-z0-9_:*=./-]/.test(line[j])) j++;
        tokens.push({ text: line.slice(i, j), kind: 'flag' });
        i = j;
        plainStart = i;
        continue;
      }
      if (isShellOrRc && /[A-Za-z]/.test(line[i + 1] ?? '')) {
        flushPlain(i);
        let j = i + 1;
        while (j < line.length && /[A-Za-z0-9_=-]/.test(line[j])) j++;
        tokens.push({ text: line.slice(i, j), kind: 'flag' });
        i = j;
        plainStart = i;
        continue;
      }
    }

    // Unquoted Bazel labels in plain CLI lines (e.g., bazel build //gateway/app:gateway_ecu)
    if (
      (ch === '@' || (ch === '/' && line[i + 1] === '/')) &&
      (i === 0 || /[\s(=,]/.test(line[i - 1]))
    ) {
      let j = i;
      while (j < line.length && !/[\s)'"\],;]/.test(line[j])) j++;
      const slice = line.slice(i, j);
      if (LABEL_RE.test(slice)) {
        flushPlain(i);
        tokens.push({ text: slice, kind: 'label' });
        i = j;
        plainStart = i;
        continue;
      }
    }

    // Numbers
    if (/\d/.test(ch) && isWordBoundaryBefore(line, i)) {
      flushPlain(i);
      let j = i;
      if (line.slice(i, i + 2).toLowerCase() === '0x') {
        j += 2;
        while (j < line.length && /[0-9a-fA-F]/.test(line[j])) j++;
      } else {
        while (j < line.length && /[0-9.]/.test(line[j])) j++;
        if (j < line.length && /[KMGT]/.test(line[j])) j++;
      }
      tokens.push({ text: line.slice(i, j), kind: 'number' });
      i = j;
      plainStart = i;
      continue;
    }

    // Identifiers, keywords, and function calls
    if (IDENT_START.test(ch) && isWordBoundaryBefore(line, i)) {
      let j = i + 1;
      while (j < line.length && IDENT_CHAR.test(line[j])) j++;
      const word = line.slice(i, j);
      let kind: TokenKind | null = null;
      if (KEYWORDS.has(word)) {
        kind = 'keyword';
      } else if (line[j] === '(') {
        kind = 'func';
      }
      if (kind) {
        flushPlain(i);
        tokens.push({ text: word, kind });
        i = j;
        plainStart = i;
        continue;
      }
      i = j;
      continue;
    }

    i++;
  }

  flushPlain(line.length);
  return tokens;
}

export function tokenizeCode(code: string, filename = ''): HighlightToken[][] {
  return code.split('\n').map((line) => tokenizeLine(line, filename));
}
