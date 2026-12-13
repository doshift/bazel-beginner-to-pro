#pragma once
#include <cstdint>
#include <vector>

#include "gateway/hal/bus_interface.h"

namespace gateway::security {

// Deterministic FNV-1a keyed MAC simulating AUTOSAR SecOC frame authentication
uint32_t compute_secoc_mac(uint16_t src_ecu_id, uint32_t msg_id, const std::vector<uint8_t>& payload);

// Returns true iff frame passes SecOC verification (or SecOC is disabled via --config=no_secoc)
bool verify_frame(const gateway::hal::RawFrame& frame, bool route_requires_secoc);

bool secoc_enforcement_enabled();

}  // namespace gateway::security
