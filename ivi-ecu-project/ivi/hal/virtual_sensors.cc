#include "ivi/hal/sensor_bridge.h"

namespace ivi::hal {

std::string SensorBridge::driver_name() const {
  return "VirtualLaptopSensorSim";
}

}  // namespace ivi::hal
