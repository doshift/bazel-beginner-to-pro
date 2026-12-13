#pragma once
#include "ivi/hal/sensor_bridge.h"
#include "ivi/ipc/event_bus.h"

namespace ivi::daemons {

// Background Daemon #2: processes driver taps from HMI and executes vehicle actions.
class ActionDaemon {
 public:
  int process_pending(ivi::hal::SensorBridge& hal, ivi::ipc::EventBus& bus);
  int rejected_count() const { return rejected_; }

 private:
  int rejected_ = 0;
};

}  // namespace ivi::daemons
