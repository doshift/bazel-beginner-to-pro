# Starlark Language — Principal Architect Inside-Out Reference

## 1. Why Starlark Exists (3 Core Guarantees)
Starlark (formerly Skylark, implemented in `net.starlark.java` inside Bazel's JVM) is a **deterministic, side-effect-free, Turing-incomplete dialect of Python**:
1. **Bit-for-Bit Determinism:** No filesystem reads (`open()`), no network, no wall-clock time, no randomness, and insertion-ordered `dict`s.
2. **Lock-Free Multi-Core Parallelism (Deep Freezing):** When a `.bzl` file finishes loading (`BzlLoadFunction`), Skyframe **deeply freezes** every module-level global (lists, dicts, structs become immutable). Dozens of threads then evaluate thousands of `BUILD.bazel` packages concurrently with zero locks.
3. **Guaranteed Termination:** No `while` loops and no recursion (direct or mutual). Analysis is mathematically guaranteed to terminate.

---

## 2. The 4 Starlark Dialects & Execution Phases

| Dialect | Phase | Allowed | Banned |
| :--- | :--- | :--- | :--- |
| **`MODULE.bazel`** | Phase 0 (Bzlmod MVS) | `module`, `bazel_dep`, `use_extension`, `use_repo`, `*_override`, `register_toolchains` | `load()`, `def`, `for`, `if`, targets |
| **`repository_rule` / `module_extension`** | Phase 0 (Controlled I/O) | `repository_ctx.download_and_extract(sha256=...)`, `file()`, `execute()`, `module_ctx` | Unpinned fetches; cannot run in Analysis |
| **`BUILD.bazel`** | Phase 1 (Loading) | `load()`, `package()`, `package_group()`, `glob()`, `select()`, rules, macros, comprehensions, top-level `for` | `def`, top-level `if/elif/else`, `ctx`, actions |
| **`*.bzl`** | Phase 1 (Macros) & Phase 2 (Analysis) | `def`, `lambda`, `if`/`for`, `rule()`, `subrule()`, `macro()`, `aspect()`, `provider()`, `transition()`, `ctx.actions.*`, `depset()`, `json`, `proto` | `while`, recursion, `class`, `try/except`, `yield`, `open()`, mutating frozen globals |

---

## 3. Complete Language Spec & Python Gotchas
- **Types:** `None`, `bool`, arbitrary-precision `int`, IEEE-754 `float`, UTF-8 `string`, `tuple`, `list`, insertion-ordered `dict`, `set` (Bazel 8+), `depset`, `struct`, `File`, `Label`, `Target`.
- **Syntax Gotchas vs. Python:**
  - **NO f-strings** → use `"%s:%d" % (a, b)` or `"{a}:{b}".format(a=a, b=b)`.
  - **NO `**` power operator** and **NO `is` / `is not`** → use `== None` / `!= None`.
  - **NO `while`, recursion, `class`, `try/except`, `yield`, `async/await`**.
  - **Encapsulation:** `load()` must appear at the top of the file; `_private` symbols cannot be loaded by other files; `visibility(["//bzl/..."])` controls which packages may `load()` a `.bzl` file.

---

## 4. `depset` Internals & All 4 Traversal Orders
A `depset` is an immutable DAG of pointers merged in **O(1)** time/RAM. Never call `.to_list()` inside a rule `_impl(ctx)` (causes O(N²) JVM OOM); pass it lazily to `inputs = ds` and `ctx.actions.args().add_all(ds, map_each = _fn)`.
- **`"default"`:** Unspecified deterministic order; compatible with all other orders.
- **`"postorder"`:** Children before parent (`L → R → Root`).
- **`"preorder"`:** Parent before children (`Root → L → R`; great for Python/Java override precedence).
- **`"topological"`:** Root before ALL transitive dependencies (ideal for diamond C++ linker library ordering).
- Mixing two incompatible non-default orders throws an error.

---

## 5. Modules vs. Rules vs. Symbolic Macros (Code Organization & Use-Cases)

```text
repo/
├── MODULE.bazel             # 1. MODULE: BCR deps + use_extension() (Phase 0)
├── toolchains/arm/ext.bzl   #    module_extension() + repository_rule() (SHA-256 I/O)
├── bzl/
│   ├── BUILD.bazel          #    Marks //bzl as a loadable package
│   ├── routing_codegen.bzl  # 2. RULE: rule() + provider() + ctx.actions.run (Phase 2)
│   ├── ecu_swc.bzl          # 3. SYMBOLIC MACRO: macro() wrapping cc_library + cc_test (Phase 1)
│   └── sbom_aspect.bzl      #    Cross-cutting aspect()
├── tools/codegen/           #    Real host executables (Python/Go/C++) invoked via cfg="exec"
├── idl/BUILD.bazel          #    Calls Custom Rule (routing_codegen)
└── gateway/router/BUILD.bazel #  Calls Symbolic Macro (gateway_swc)
```

- **Module (`MODULE.bazel` + `module_extension`):** Fetch external BCR rulesets or SHA-256 pinned proprietary compilers/SDKs in Phase 0.
- **Rule (`rule()`):** Run a new tool or emit new files/Providers in Phase 2 Analysis (`ctx.actions.run`, `declare_file`/`declare_directory`, `cfg = "exec"`).
- **Symbolic Macro (`macro()`):** Compose existing rules (`cc_library` + private colocated `cc_test`) behind a clean, typed 10-line API in Phase 1 Loading.
- **`aspect()`:** Walks `deps` / `implementation_deps` sideways to attach SBOM, MISRA lint, or IDE extraction without editing `BUILD.bazel`.
- **`subrule()`:** Reusable Analysis fragment shared cleanly across custom rules.
- **`build_setting` & `transition()`:** Typed CLI flags (`config.bool`, `config.string`), `cfg = "exec"` host tools, and 1:N split transitions for multi-ECU builds (keep canonical to avoid Analysis cache thrashing).
- **Toolchains:** `toolchain_type()` → `ToolchainInfo` → `toolchain(exec_compatible_with, target_compatible_with)` → `register_toolchains()` → `ctx.toolchains[...]`.

---

## 6. Testing, Linting & Profiling Starlark
- **Unit testing:** `@bazel_skylib//lib:unittest.bzl` (`analysistest.make`) or `@rules_testing//lib:analysis_test.bzl`.
- **Lint & docs:** `buildifier --mode=check --lint=warn -r .`, `buildozer`, `stardoc`.
- **Profiling:** `bazel build //... --starlark_cpu_profile=starlark.pprof --profile=trace.gz && go tool pprof -http=:8080 starlark.pprof`.
