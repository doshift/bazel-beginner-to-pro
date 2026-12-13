#pragma once
#include <cstdint>

#include "gateway/hal/bus_interface.h"

namespace sim::ecus {

struct PowertrainEcu {
  static gateway::hal::RawFrame emit_torque_frame(uint16_t torque_nm, uint16_t rpm);
};

struct BodyEcu {
  static gateway::hal::RawFrame emit_speed_frame(uint16_t speed_kmh, uint16_t door_closed);
};

struct AdasEcu {
  static gateway::hal::RawFrame emit_brake_request(uint16_t decel_bar, uint16_t aeb_active);
};

}  // namespace sim::ecus
