#include "gateway/router/gateway_router.h"

#include "gateway/codecs/frame_codecs.h"
#include "gateway/security/secoc_firewall.h"
#include "idl/routing_table.h"

namespace gateway::router {

GatewayRouter::GatewayRouter(gateway::hal::IBusDriver& bus) : bus_(bus) {}

RouteOutcome GatewayRouter::process_inbound(const gateway::hal::RawFrame& inbound) {
  for (size_t i = 0; i < gateway::idl::kRouteCount; ++i) {
    const auto& rule = gateway::idl::kRoutingTable[i];
    if (rule.src_bus != inbound.bus || rule.src_msg_id != inbound.msg_id) {
      continue;
    }

    // 1. Source ECU allowlist check
    if (rule.src_ecu_id != inbound.src_ecu_id) {
      ++dropped_;
      return {RouteStatus::kDroppedUnauthorizedEcu, rule.name, {}};
    }

    // 2. SecOC cryptographic authentication check
    if (!gateway::security::verify_frame(inbound, rule.require_secoc)) {
      ++dropped_;
      return {RouteStatus::kDroppedSecocFailed, rule.name, {}};
    }

    // 3. Protocol translation (e.g., CAN-FD -> Automotive Ethernet SOME/IP)
    auto out_payload = gateway::codecs::translate_payload(
        rule.src_bus, rule.dst_bus, rule.dst_msg_id, inbound.payload);

    gateway::hal::RawFrame outbound{
        rule.dst_bus,
        rule.dst_msg_id,
        inbound.src_ecu_id,
        out_payload,
        gateway::security::compute_secoc_mac(inbound.src_ecu_id, rule.dst_msg_id, out_payload),
    };

    bus_.transmit(outbound);
    ++forwarded_;
    return {RouteStatus::kForwarded, rule.name, outbound};
  }

  ++dropped_;
  return {RouteStatus::kDroppedNoRoute, "UNMATCHED", {}};
}

}  // namespace gateway::router
