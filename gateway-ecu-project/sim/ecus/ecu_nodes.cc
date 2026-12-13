#include "sim/ecus/ecu_nodes.h"

#include "gateway/codecs/frame_codecs.h"
#include "gateway/security/secoc_firewall.h"

namespace sim::ecus {

gateway::hal::RawFrame PowertrainEcu::emit_torque_frame(uint16_t torque_nm, uint16_t rpm) {
  auto payload = gateway::codecs::encode_can_signal({torque_nm, rpm});
  return {
      gateway::idl::BusKind::CAN_FD,
      0x101u,
      0x10u,
      payload,
      gateway::security::compute_secoc_mac(0x10u, 0x101u, payload),
  };
}

gateway::hal::RawFrame BodyEcu::emit_speed_frame(uint16_t speed_kmh, uint16_t door_closed) {
  auto payload = gateway::codecs::encode_can_signal({speed_kmh, door_closed});
  return {
      gateway::idl::BusKind::CLASSIC_CAN,
      0x305u,
      0x30u,
      payload,
      gateway::security::compute_secoc_mac(0x30u, 0x305u, payload),
  };
}

gateway::hal::RawFrame AdasEcu::emit_brake_request(uint16_t decel_bar, uint16_t aeb_active) {
  auto payload = gateway::codecs::encode_someip_packet(0x8202u, {decel_bar, aeb_active});
  return {
      gateway::idl::BusKind::ETH_SOMEIP,
      0x8202u,
      0x20u,
      payload,
      gateway::security::compute_secoc_mac(0x20u, 0x8202u, payload),
  };
}

}  // namespace sim::ecus
