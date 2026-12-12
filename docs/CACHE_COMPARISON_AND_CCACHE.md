# Build Caching Comparison: Bazel vs. Yocto sstate vs. ccache vs. sccache

## 1. Engineering Comparison Matrix

| System | Granularity | Cache Key Inputs | Early Cutoff / Equivalence | Hermeticity | Automotive / SDV Fit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bazel AC + CAS** | Every Action (compile, link, codegen, pack, SIL test) | Sorted Merkle Input Root + Command proto (`argv`, strict env, platform) | **Skyframe Early Cutoff** (identical output SHA-256 prunes downstream link/test) | Strict OS sandbox (Linux namespaces / `sandbox-exec`) | Polyglot ECU/ADAS/IVI apps, CI, SIL testing |
| **Yocto `sstate-cache` + HashEquiv** | BitBake Recipe Task (`do_compile`, `do_install`, `do_package`) | Task signature (`sigdata`) + HashEquiv `unihash` | **Hash Equivalence server** maps identical output hashes (`outhash`) to shared `unihash` | Per-recipe sysroot + `pseudo` fakeroot | Embedded Linux OS, kernel, BSP & rootfs assembly |
| **`ccache`** | Single C/C++ compile (`.c/.cc -> .o`) | Direct mode (source + headers + flags) or `-E` preprocessed output | None | None (host filesystem) | Legacy Make/CMake projects prior to Bazel |
| **`sccache`** | Single C/C++/Rust/CUDA compile | Compiler hash + flags + headers/preprocessed source | None | None | CMake/Cargo teams wanting S3/GCS compiler caching |
| **Nix Store** | Whole package derivation | Input-addressed derivation hash (or CA derivations) | Experimental CA derivations | Strict sandbox + `/nix/store` | Reproducible dev shells & hermetic toolchain packaging |

## 2. Can You Use `ccache` Inside a Bazel Project?
**Short answer:** Technically yes, but in production it is almost always an **anti-pattern**.

### Why It Usually Hurts
1. **Breaks Sandboxing:** Bazel sandboxes block writes to `~/.ccache`. Allowing writes via `--sandbox_writable_path` or `--spawn_strategy=local` introduces shared mutable host state and weakens hermeticity.
2. **Double-Hashing Tax:** Bazel already hashes all inputs into the Action Digest; `ccache` runs a second preprocessing/hashing pass on misses and never executes on Bazel hits.
3. **Narrow Scope & No RBE:** `ccache` cannot cache linking, ARXML/Simulink codegen, Python, or SIL tests, and cannot work on stateless Remote Execution workers.

### The 1 Valid Exception (Legacy Migration Bridge)
When wrapping an opaque legacy CMake/Make sub-project inside **`rules_foreign_cc`** as a single Bazel action, editing one `.c` file misses the entire Bazel action. Wiring `ccache` inside that temporary bridge speeds up local rebuilds until you split the library into granular native `cc_library` targets.

### How to Wire `ccache` Into Bazel (If Needed Locally)
```bazelrc
# .bazelrc (Local migration profile ONLY — never on CI/RBE)
build:legacy-ccache --sandbox_writable_path=$HOME/.ccache
build:legacy-ccache --action_env=CCACHE_DIR=$HOME/.ccache
build:legacy-ccache --action_env=CCACHE_NOHASHDIR=1
build:legacy-ccache --action_env=CCACHE_SLOPPINESS=time_macros,file_macro
```
*(Setting `CCACHE_NOHASHDIR=1` is mandatory because Bazel executes each action inside a randomized sandbox directory path.)*

### Recommended Native Replacement
Replace `ccache` completely with granular `cc_library` targets + Bazel's Combined Cache (`--disk_cache` + read-only `--remote_cache` + `--remote_download_toplevel`).
