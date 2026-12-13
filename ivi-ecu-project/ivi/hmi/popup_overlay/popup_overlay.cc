#include "ivi/hmi/popup_overlay/popup_overlay.h"

namespace ivi::hmi {

int PopupOverlay::pull_alerts(ivi::ipc::EventBus& bus) {
  int count = 0;
  while (const auto msg = bus.pop_alert()) {
    active_alert_ = msg;
    ++count;
  }
  return count;
}

std::string PopupOverlay::banner_text() const {
  if (!active_alert_) return "No active alerts";
  return "[" + active_alert_->severity + "] " + active_alert_->title +
         " (measured=" + std::to_string(active_alert_->measured_value) + ")";
}

void PopupOverlay::tap_acknowledge(ivi::ipc::EventBus& bus) {
  active_alert_.reset();
  bus.publish_user_action({ivi::idl::ActionCode::kACK_ALERT, 0});
}

void PopupOverlay::tap_set_climate(ivi::ipc::EventBus& bus, int target_c) {
  bus.publish_user_action({ivi::idl::ActionCode::kSET_CLIMATE, target_c});
}

}  // namespace ivi::hmi
