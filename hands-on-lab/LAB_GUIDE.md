# 15-Minute Hands-On CLI Lab (Day 1 & Day 2 Muscle Memory)

Run these commands inside `hands-on-lab/` using `bazelisk` (or `bazel`):

1. **Build & Test:**
   ```bash
   bazelisk build //app:ecu_sim
   bazelisk test //...
   ```
2. **Watch Skyframe Early-Cutoff Pruning:**
   Add a `// test comment` line to `math/fixed_point.cc` and re-run `bazelisk build //app:ecu_sim`.
3. **Run All 3 Graph Queries:**
   ```bash
   bazelisk query 'rdeps(//..., //math:fixed_point.cc)'
   bazelisk cquery 'deps(//app:ecu_sim)'
   bazelisk aquery 'mnemonic("CppCompile", //app:ecu_sim)'
   ```
4. **Verify Local Disk Cache Survives `bazel clean`:**
   ```bash
   bazelisk build //... --disk_cache=~/.cache/bazel-lab
   bazelisk clean
   bazelisk build //... --disk_cache=~/.cache/bazel-lab
   ```
5. **Break Visibility Intentionally:**
   Change `visibility = ["//app:__pkg__"]` in `math/BUILD.bazel` to `[]` and re-run `bazelisk build //app:ecu_sim` to observe Bazel's architectural boundary error.
6. **Legacy Make vs. Bazel Side-by-Side:**
   ```bash
   make && ./build/ecu_sim
   bazelisk run //app:ecu_sim
   ```
