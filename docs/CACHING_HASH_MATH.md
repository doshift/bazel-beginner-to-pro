# Bazel Caching Internals & Cryptographic Hash Math

## 1. The Digest Tuple & Collision Math
Every blob, directory, command, and action in Bazel's REAPI v2 cache is keyed by:

- **Digest Tuple:** `D(m) = (H(m), |m|)` where `H` is SHA-256 (default) or BLAKE3 (`--digest_function=blake3`) and `|m|` is byte length.
- **Birthday Paradox Collision Probability:** For `n` cached artifacts in a 256-bit space:
  `P(collision) ≈ n² / 2²⁵⁷`. At `n = 10¹²` artifacts, `P ≈ 4.3 × 10⁻⁵⁴`.
- **Strict Avalanche Criterion:** Flipping 1 bit in any input flips ~50% (~128/256) of the output digest bits — explaining why a single leaked `PATH` entry causes a 100% cache miss.

## 2. The 4-Layer REAPI v2 Hashing Pipeline
1. **Leaf Files (`FileNode`):** Hash raw file bytes only (discard `mtime`, UID, and absolute paths). Keep relative name + `is_executable`.
2. **Sorted Directory Merkle Tree (`Directory` Proto):** Sort `files`, `directories`, and `symlinks` lexicographically by UTF-8 `name` before serializing and hashing bottom-up into `D_input_root`. Unchanged subtrees (e.g., a 500MB compiler directory) keep identical hashes and incur 0 bytes of re-upload.
3. **Canonical Command (`Command` Proto):** Serialize `argv`, lexicographically sorted `environment_variables`, sorted `output_paths`, and `platform` constraints into `D_cmd`.
4. **Action Key (`Action` Proto):** Hash `D_cmd + D_input_root + do_not_cache` into `D_action` — the exact Action Cache lookup key.

## 3. Two-Step Remote/Disk Lookup vs. Local Fast Path
- **Remote / Disk Cache:** (1) `GetActionResult(D_action)` in O(1); (2) `FindMissingBlobs` confirms every referenced output blob still exists in CAS (if LRU evicted even one blob, Bazel downgrades to a Cache Miss).
- **Local Workspace Fast Path (`ActionKeyCacher`):** Uses `lstat(mtime, size, inode)` in Skyframe `FileStateValue` to skip re-reading unchanged files and streams `(action_key, argv, env, input_digests)` into a flat local `Fingerprint` in microseconds.
