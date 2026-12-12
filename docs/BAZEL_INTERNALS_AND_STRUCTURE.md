# What Bazel Is Written In & Scalable Directory Structures

## 1. What Is Bazel Written In?

Bazel uses a **multi-language client-server architecture** where each language solves a specific systems constraint:

| Layer | Language | Codebase Location | Why This Language? |
| :--- | :--- | :--- | :--- |
| **CLI Launcher & OS Sandboxes** | **C++** (~15%) | `src/main/cpp/`, `src/main/tools/` | Sub-5ms CLI startup without JVM boot overhead; direct kernel syscalls for Linux namespaces (`unshare`/`clone`), `process-wrapper`, and JNI hooks. |
| **Persistent Stateful Daemon** | **Java / JVM** (~65%) | `src/main/java/com/google/devtools/build/` | Long-lived in-memory heap holding millions of Skyframe DAG nodes, high-concurrency evaluation, Starlark interpreter (`net.starlark.java`), Bzlmod MVS resolver, REAPI v2 gRPC client, and Query engines. |
| **Build Logic & Rulesets** | **Starlark** | External Bzlmod modules (`rules_cc`, `rules_go`, `rules_python`) + repo `bzl/` | Deterministic, side-effect-free Python dialect (no file/network I/O during analysis). Externalized via Starlarkification (Bazel 8/9) so rules upgrade independently of Bazel. |
| **Wire & Hashing Contracts** | **Protobuf + gRPC** | `src/main/protobuf/`, `remote-apis` | Cross-language binary schemas for Client↔Server IPC, REAPI v2 (`Action`/`Command`/`Directory` Merkle digests), Persistent Workers, and Build Event Protocol (`BEP`). |
| **Surrounding Ecosystem** | **Go & Python** | `bazelisk`, `buildifier`, `buildozer`, `gazelle` (Go); CI/parity/AI tooling (Python/Go) | Go ships zero-dependency static CLI binaries; Python & Go drive ELF parity checks, BEP telemetry, and gated AI migration workflows. |

---

## 2. Recommended Source Repository Directory Structure

A layout that scales cleanly from 2 packages to 10,000+ targets in enterprise/embedded monorepos:

```text
my-sdv-repo/
├── .bazelversion                  # Exact Bazel version pin read by Bazelisk (e.g. 8.2.1)
├── .bazelrc                       # Imports modular rc files + try-import user.bazelrc
├── .gitignore                     # Must ignore bazel-* symlinks and user.bazelrc
├── MODULE.bazel                   # Direct Bzlmod dependencies + toolchain extensions
├── MODULE.bazel.lock              # Committed MVS lockfile with exact SHA-256 digests
├── platforms/
│   └── BUILD.bazel                # constraint_setting, constraint_value, platform() targets
├── toolchains/
│   ├── arm_gcc/                   # Pinned hermetic compiler extension + cc_toolchain_config
│   └── ghs/                       # Proprietary compiler wrapper + scoped FlexLM RBE pool
├── bzl/
│   ├── ecu_macros.bzl             # Typed Bazel 8+ Symbolic Macros for feature teams
│   ├── arxml_codegen.bzl          # Hermetic Starlark rule using declare_directory TreeArtifacts
│   └── lint_aspect.bzl            # Non-invasive static analysis / SBOM Aspects
├── third_party/
│   └── ...                        # Thin BUILD overlays, licenses, and visibility firewalls
├── ecu/
│   ├── math/                      # Granular leaf package
│   │   ├── BUILD.bazel            # default_visibility = ["//visibility:private"]
│   │   ├── fixed_point.h
│   │   ├── fixed_point.cc
│   │   └── fixed_point_test.cc
│   ├── hal/
│   │   ├── BUILD.bazel            # Exposes :hal_api via package_group; internals stay private
│   │   └── ...
│   └── control/
│       ├── BUILD.bazel            # Colocated srcs + hdrs + unit/SIL test
│       ├── pid.h
│       ├── pid.cc
│       └── pid_test.cc
└── tools/
    ├── bazelrc/                   # caching.bazelrc, ci.bazelrc, hermetic.bazelrc
    └── parity/                    # verify_elf_parity.py & AI migration verification scripts
```

### Key Layout Rules
1. **Colocate `.h`, `.cc`, `_test.cc`, and `BUILD.bazel` by domain** — avoid legacy Make layouts that separate top-level `include/`, `src/`, and `tests/`.
2. **One cohesive library per package** — maximizes Skyframe early-cutoff pruning and remote cache reuse.
3. **Private visibility by default** — use `package_group` targets as compile-time architectural boundaries.

---

## 3. Bazel's Internal Output & Cache Directory Tree (Outside Git)

Bazel never pollutes your source tree with `.o` files. Everything lives under `output_user_root`:

```text
~/.cache/bazel/_bazel_<user>/                 # output_user_root
├── <md5_of_workspace_path>/                  # output_base (1 isolated dir per checkout)
│   ├── server/                               # JVM server lock, PID, gRPC port, jvm.out
│   ├── external/                             # Unpacked Bzlmod repos & hermetic toolchains
│   ├── action_cache/                         # Local ActionKeyCacher fast-path DB
│   └── execroot/_main/                       # Sandboxed symlink forest of declared inputs
│       └── bazel-out/
│           ├── k8-fastbuild/bin/             # Host/SIL build outputs
│           └── arm64-opt/bin/                # Cross-compiled ECU outputs (zero collision!)
└── cache/
    ├── repos/v1/                             # --repository_cache (survives bazel clean)
    └── disk/                                 # --disk_cache AC + CAS (survives bazel clean)
```

Convenience symlinks created at the workspace root (`bazel-bin`, `bazel-out`, `bazel-testlogs`, `bazel-<repo>`) are read-only pointers into `output_base` and must always be in `.gitignore`.
