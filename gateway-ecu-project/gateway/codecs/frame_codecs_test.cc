#include "gateway/codecs/frame_codecs.h"

#include <cassert>
#include <iostream>

int main() {
  using gateway::codecs::CanonicalSignal;
  using gateway::idl::BusKind;

  // Powertrain sends 280 Nm torque @ 3200 RPM over CAN-FD -> Gateway translates to SOME/IP
  auto can_bytes = gateway::codecs::encode_can_signal({280, 3200});
  auto someip_bytes = gateway::codecs::translate_payload(
      BusKind::CAN_FD, BusKind::ETH_SOMEIP, 0x8101, can_bytes);

  assert(someip_bytes.size() == 8);
  auto decoded = gateway::codecs::decode_someip_packet(someip_bytes);
  assert(decoded.value_primary == 280);
  assert(decoded.value_secondary == 3200);

  std::cout << "[PASS] frame_codecs_test (CAN-FD <-> SOME/IP translation)\n";
  return 0;
}
