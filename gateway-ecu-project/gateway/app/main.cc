#include <iostream>

#include "gateway/app/build_info.h"
#include "gateway/hal/bus_interface.h"
#include "gateway/router/gateway_router.h"
#include "sim/ecus/ecu_nodes.h"

int main() {
  auto& bus = gateway::hal::active_bus_driver();
  bus.clear();
  gateway::router::GatewayRouter router(bus);

  std::cout << "=== " << gateway::app::gateway_build_label() << " ===\n";
  std::cout << "Active HAL Driver : " << bus.driver_name() << "\n\n";

  // 1. Powertrain ECU (CAN-FD) -> Gateway -> ADAS ECU (SOME/IP)
  auto pt_tx = sim::ecus::PowertrainEcu::emit_torque_frame(/*torque_nm=*/295, /*rpm=*/3400);
  auto r1 = router.process_inbound(pt_tx);
  std::cout << "[Route 1] Powertrain CAN-FD (0x101) -> ADAS SOME/IP (0x8101): "
            << (r1.status == gateway::router::RouteStatus::kForwarded ? "FORWARDED" : "DROPPED")
            << " (" << r1.route_name << ")\n";

  // 2. Body ECU (Classic CAN) -> Gateway -> Powertrain ECU (CAN-FD)
  auto body_tx = sim::ecus::BodyEcu::emit_speed_frame(/*speed_kmh=*/105, /*door_closed=*/1);
  auto r2 = router.process_inbound(body_tx);
  std::cout << "[Route 2] Body Classic CAN (0x305)  -> Powertrain CAN-FD (0x105): "
            << (r2.status == gateway::router::RouteStatus::kForwarded ? "FORWARDED" : "DROPPED")
            << " (" << r2.route_name << ")\n";

  // 3. ADAS ECU (SOME/IP) -> Gateway -> Powertrain ECU (CAN-FD) emergency brake request
  auto adas_tx = sim::ecus::AdasEcu::emit_brake_request(/*decel_bar=*/85, /*aeb_active=*/1);
  auto r3 = router.process_inbound(adas_tx);
  std::cout << "[Route 3] ADAS SOME/IP (0x8202)     -> Powertrain CAN-FD (0x102): "
            << (r3.status == gateway::router::RouteStatus::kForwarded ? "FORWARDED" : "DROPPED")
            << " (" << r3.route_name << ")\n";

  std::cout << "\nSummary: forwarded=" << router.forwarded_count()
            << " dropped=" << router.dropped_count()
            << " total_tx=" << bus.transmitted_frames().size() << "\n";
  return 0;
}
