# Greenfield Automotive Gateway ECU — Bazel Reference Project

A runnable greenfield Central Gateway ECU that routes & translates frames between:
- **Powertrain ECU** (`CAN-FD`)
- **ADAS ECU** (`Automotive Ethernet / SOME/IP`)
- **Body ECU** (`Classic CAN`)
- **Diagnostics** (`UDS`)

## Quick Commands

```bash
cd gateway-ecu-project

# 1. Run all unit & multi-ECU SIL tests (default host_sim platform + SecOC ON)
bazel test //...

# 2. Run the Gateway ECU simulator
bazel run //gateway/app:gateway_ecu

# 3. Switch HAL driver via declarative platform() + select()
bazel run //gateway/app:gateway_ecu --config=embedded

# 4. Toggle SecOC firewall via typed Starlark bool_flag
bazel test //... --config=no_secoc

# 5. Run cross-cutting SBOM Aspect without editing any BUILD.bazel
bazel build //gateway/app:gateway_ecu \
  --aspects=//bzl:sbom_aspect.bzl%gateway_sbom_aspect \
  --output_groups=sbom

# 6. Inspect all 3 Skyframe graphs (Loading / Analysis / Action)
bazel query 'deps(//gateway/app:gateway_ecu)'
bazel cquery 'deps(//gateway/hal:bus_hal)' --config=embedded
bazel aquery 'mnemonic("GatewayRoutingCodegen", //idl:routing_table_hdr)'
```
