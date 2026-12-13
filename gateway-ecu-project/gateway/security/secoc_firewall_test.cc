#include "gateway/security/secoc_firewall.h"

#include <cassert>
#include <iostream>

int main() {
  gateway::hal::RawFrame valid{
      gateway::idl::BusKind::CAN_FD,
      0x101u,
      0x10u,
      {0x18, 0x01, 0x80, 0x0C},
      0u,
  };
  valid.mac_tag = gateway::security::compute_secoc_mac(valid.src_ecu_id, valid.msg_id, valid.payload);
  assert(gateway::security::verify_frame(valid, /*route_requires_secoc=*/true));

  // Spoofed MAC must be rejected when SecOC is active
  gateway::hal::RawFrame spoofed = valid;
  spoofed.mac_tag ^= 0xDEADBEEFu;
  if (gateway::security::secoc_enforcement_enabled()) {
    assert(!gateway::security::verify_frame(spoofed, /*route_requires_secoc=*/true));
  }

  std::cout << "[PASS] secoc_firewall_test (SecOC active="
            << gateway::security::secoc_enforcement_enabled() << ")\n";
  return 0;
}
