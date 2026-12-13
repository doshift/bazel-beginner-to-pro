#pragma once
#include <cstdint>
#include <string>
#include <vector>

#include "idl/routing_table.h"

namespace gateway::hal {

struct RawFrame {
  gateway::idl::BusKind bus;
  uint32_t msg_id;
  uint16_t src_ecu_id;
  std::vector<uint8_t> payload;
  uint32_t mac_tag;  // SecOC truncated MAC
};

class IBusDriver {
 public:
  virtual ~IBusDriver() = default;
  virtual const char* driver_name() const = 0;
  virtual bool transmit(const RawFrame& frame) = 0;
  virtual std::vector<RawFrame> transmitted_frames() const = 0;
  virtual void clear() = 0;
};

// Implemented by virtual_bus.cc (host SIL) or hw_can_stub.cc (ARM R52 target) via Bazel select().
IBusDriver& active_bus_driver();

}  // namespace gateway::hal
