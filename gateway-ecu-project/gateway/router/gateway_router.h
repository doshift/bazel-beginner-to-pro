#pragma once
#include <cstdint>
#include <string>

#include "gateway/hal/bus_interface.h"

namespace gateway::router {

enum class RouteStatus {
  kForwarded,
  kDroppedNoRoute,
  kDroppedUnauthorizedEcu,
  kDroppedSecocFailed,
};

struct RouteOutcome {
  RouteStatus status;
  const char* route_name;
  gateway::hal::RawFrame forwarded_frame;
};

class GatewayRouter {
 public:
  explicit GatewayRouter(gateway::hal::IBusDriver& bus);

  // Processes an inbound frame from any ECU bus, enforces SecOC + allowlist,
  // translates payload protocol (e.g. CAN-FD -> SOME/IP), and transmits to destination bus.
  RouteOutcome process_inbound(const gateway::hal::RawFrame& inbound);

  uint32_t forwarded_count() const { return forwarded_; }
  uint32_t dropped_count() const { return dropped_; }

 private:
  gateway::hal::IBusDriver& bus_;
  uint32_t forwarded_ = 0;
  uint32_t dropped_ = 0;
};

}  // namespace gateway::router
