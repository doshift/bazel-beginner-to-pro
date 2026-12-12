# Starlark Language & Bazel File Syntax Guide

## What Language Can You Use to Write Bazel Files?
- **Bazel files (`MODULE.bazel`, `BUILD.bazel`, `*.bzl`):** Written **exclusively in Starlark** (formerly Skylark), a deterministic, sandboxed dialect of Python.
- **External build tools invoked by rules (`cfg = "exec"`):** Can be written in **any language** (Python, Go, C++, Rust, Java). Starlark declares inputs/outputs and runs those binaries inside sandboxes.
- **Automated `BUILD` file generators:** Typically written in **Go** (Gazelle, Buildozer) or **Python** (AST/compile_commands.json extractors).

## Starlark vs. Standard Python
| Feature | Python | Starlark | Why? |
| :--- | :--- | :--- | :--- |
| `for` loops, comprehensions, `dict`, `list` | Yes | Yes (dicts preserve deterministic order) | Clean declarative graph construction |
| `while` loops / recursion | Yes | **Banned** | Guarantees Analysis always terminates |
| `class`, `try/except`, `yield` | Yes | **Banned** | Use immutable `struct()` and `provider()` |
| File I/O (`open`), network, clock | Yes | **Banned** | Guarantees reproducible, side-effect-free Analysis |
| Mutable shared module globals | Yes | **Frozen after load** | Safe lock-free parallel package evaluation in Skyframe |

## Core File Roles
1. **`MODULE.bazel`:** Root Bzlmod dependency manifest (`bazel_dep`, `use_extension`, `register_toolchains`). Pinned in `MODULE.bazel.lock`.
2. **`BUILD.bazel`:** Package-level targets (`cc_library`, `cc_binary`, `cc_test`), visibility firewalls, and `select()` variant branching. No `def` statements allowed.
3. **`*.bzl`:** Reusable custom `rule()`, Bazel 8+ Symbolic `macro()`, `provider()`, and cross-cutting `aspect()` definitions.
