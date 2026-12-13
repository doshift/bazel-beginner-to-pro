#include <cassert>
#include <iostream>

#include "gateway/codecs/frame_codecs.h"
#include "gateway/hal/bus_interface.h"
#include "gateway/router/gateway_router.h"
#include "gateway/security/secoc_firewall.h"
#include "sim/ecus/ecu_nodes.h"

int main() {
  auto& bus = gateway::hal::active_bus_driver();
  bus.clear();
  gateway::router::GatewayRouter router(bus);

  // 1. Powertrain CAN-FD (320 Nm, 4500 RPM) -> Gateway -> ADAS SOME/IP
  auto r1 = router.process_inbound(sim::ecus::PowertrainEcu::emit_torque_frame(320, 4500));
  assert(r1.status == gateway::router::RouteStatus::kForwarded);
  assert(r1.forwarded_frame.bus == gateway::idl::BusKind::ETH_SOMEIP);
  auto adas_rx = gateway::codecs::decode_someip_packet(r1.forwarded_frame.payload);
  assert(adas_rx.value_primary == 320 && adas_rx.value_secondary == 4500);

  // 2. ADAS AEB Brake Request (SOME/IP) -> Gateway -> Powertrain CAN-FD
  auto r2 = router.process_inbound(sim::ecus::AdasEcu::emit_brake_request(90, 1));
  assert(r2.status == gateway::router::RouteStatus::kForwarded);
  assert(r2.forwarded_frame.bus == gateway::idl::BusKind::CAN_FD);
  auto pt_rx = gateway::codecs::decode_can_signal(r2.forwarded_frame.payload);
  assert(pt_rx.value_primary == 90 && pt_rx.value_secondary == 1);

  // 3. Body ECU speed (Classic CAN) -> Gateway -> Powertrain CAN-FD
  auto r3 = router.process_inbound(sim::ecus::BodyEcu::emit_speed_frame(118, 1));
  assert(r3.status == gateway::router::RouteStatus::kForwarded);
  assert(r3.forwarded_frame.msg_id == 0x105u);

  // 4. Spoofed MAC attack on Powertrain torque frame -> MUST BE DROPPED when SecOC is active
  auto attack = sim::ecus::PowertrainEcu::emit_torque_frame(999, 9999);
  attack.mac_tag ^= 0x12345678u;
  auto r4 = router.process_inbound(attack);
  if (gateway::security::secoc_enforcement_enabled()) {
    assert(r4.status == gateway::router::RouteStatus::kDroppedSecocFailed);
  }

  std::cout << "[PASS] gateway_sil_test (multi-ECU CAN-FD <-> SOME/IP <-> Classic CAN routing)\n";
  return 0;
}
