#include "gateway/router/gateway_router.h"

#include <cassert>
#include <iostream>

#include "gateway/codecs/frame_codecs.h"
#include "gateway/security/secoc_firewall.h"

int main() {
  auto& bus = gateway::hal::active_bus_driver();
  bus.clear();
  gateway::router::GatewayRouter router(bus);

  // Route 1: Powertrain ECU (0x10) CAN-FD 0x101 -> ADAS ECU SOME/IP 0x8101
  auto payload = gateway::codecs::encode_can_signal({310, 4100});
  gateway::hal::RawFrame pt_frame{
      gateway::idl::BusKind::CAN_FD,
      0x101u,
      0x10u,
      payload,
      gateway::security::compute_secoc_mac(0x10u, 0x101u, payload),
  };

  auto res = router.process_inbound(pt_frame);
  assert(res.status == gateway::router::RouteStatus::kForwarded);
  assert(res.forwarded_frame.bus == gateway::idl::BusKind::ETH_SOMEIP);
  assert(res.forwarded_frame.msg_id == 0x8101u);

  // Unauthorized ECU (0x99) attempting to inject Powertrain torque frame -> DROPPED
  gateway::hal::RawFrame rogue = pt_frame;
  rogue.src_ecu_id = 0x99u;
  auto blocked = router.process_inbound(rogue);
  assert(blocked.status == gateway::router::RouteStatus::kDroppedUnauthorizedEcu);

  std::cout << "[PASS] gateway_router_test (forwarded=" << router.forwarded_count()
            << ", dropped=" << router.dropped_count() << ")\n";
  return 0;
}
