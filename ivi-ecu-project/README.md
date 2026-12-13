# Greenfield Automotive IVI ECU (Verified on Bazel 9.3.3)

An end-to-end In-Vehicle Infotainment (IVI) ECU build modeling:
- **Shared IPC Event Schema (`//idl:ivi_events`)** compiled by a host `cfg="exec"` Python codegen rule
- **2 HMI UI Components**: `//ivi/hmi/cluster_ui` + `//ivi/hmi/popup_overlay`
- **2 Background Daemons**: `//ivi/daemons/alert_daemon` + `//ivi/daemons/action_daemon`
- **Sensor HAL (`//ivi/hal:sensor_bridge`)**: `package_group` visibility firewall + `platform()` / `select()` driver swap
- **1 Deterministic IVI System Image (`//ivi/image:ivi_system_bundle`)**: packages all 4 binaries, 4 systemd `.service` units, configs, and SHA-256 manifest in one `.tar` archive
- **Closed-Loop SIL (`//sim/ivi:ivi_e2e_sil_test`)**: verifies `26 PSI` sensor fault -> alert popup -> driver tap `Acknowledge` / `Set Climate 21C` -> HMI update

## Quick Commands

```bash
bazel test //...
bazel run //ivi/image:ivi_demo
bazel run //ivi/image:ivi_demo --config=embedded
bazel test //... --config=no_popup_filter
bazel build //ivi/image:ivi_system_bundle
bazel run //ivi/image:flash_ivi_target
bazel build //ivi/image:ivi_demo --aspects=//bzl:sbom_aspect.bzl%ivi_sbom_aspect --output_groups=sbom
```
