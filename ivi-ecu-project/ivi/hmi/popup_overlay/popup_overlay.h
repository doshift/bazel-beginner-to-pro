#pragma once
#include <optional>
#include <string>
#include "ivi/ipc/event_bus.h"

namespace ivi::hmi {

// HMI Component #2: renders error/state popups from alert_daemon and sends driver taps to action_daemon.
class PopupOverlay {
 public:
  int pull_alerts(ivi::ipc::EventBus& bus);
  bool has_visible_popup() const { return active_alert_.has_value(); }
  std::string banner_text() const;

  void tap_acknowledge(ivi::ipc::EventBus& bus);
  void tap_set_climate(ivi::ipc::EventBus& bus, int target_c);

 private:
  std::optional<ivi::ipc::SensorAlertMsg> active_alert_;
};

}  // namespace ivi::hmi
