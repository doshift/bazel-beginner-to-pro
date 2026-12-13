#pragma once
#include "ivi/hal/sensor_bridge.h"
#include "ivi/ipc/event_bus.h"

namespace ivi::daemons {

// Background Daemon #1: reads external vehicle sensors and pushes HMI error/state popups.
class AlertDaemon {
 public:
  static bool popup_dedup_enabled();

  int poll_and_publish(const ivi::hal::SensorBridge& hal, ivi::ipc::EventBus& bus);
  void reset_filter() { last_tire_psi_alerted_ = false; }

 private:
  bool last_tire_psi_alerted_ = false;
  bool last_overheat_alerted_ = false;
};

}  // namespace ivi::daemons
