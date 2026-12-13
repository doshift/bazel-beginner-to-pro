#include "gateway/security/secoc_firewall.h"

namespace gateway::security {
namespace {
constexpr uint32_t kFleetSharedKey = 0x5EC0C202u;
}

uint32_t compute_secoc_mac(uint16_t src_ecu_id, uint32_t msg_id, const std::vector<uint8_t>& payload) {
  uint32_t h = 2166136261u ^ kFleetSharedKey;
  auto mix = [&](uint32_t v) {
    h ^= v;
    h *= 16777619u;
  };
  mix(src_ecu_id);
  mix(msg_id);
  for (uint8_t b : payload) mix(b);
  return h;
}

bool secoc_enforcement_enabled() {
#ifdef GATEWAY_SECOC_ENABLED
  return true;
#else
  return false;
#endif
}

bool verify_frame(const gateway::hal::RawFrame& frame, bool route_requires_secoc) {
  if (!route_requires_secoc || !secoc_enforcement_enabled()) {
    return true;
  }
  const uint32_t expected = compute_secoc_mac(frame.src_ecu_id, frame.msg_id, frame.payload);
  return frame.mac_tag == expected;
}

}  // namespace gateway::security
