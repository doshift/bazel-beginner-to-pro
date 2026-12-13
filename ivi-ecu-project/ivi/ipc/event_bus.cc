#include "ivi/ipc/event_bus.h"

namespace ivi::ipc {

void EventBus::publish_alert(SensorAlertMsg msg) {
  alerts_.push(std::move(msg));
}

std::optional<SensorAlertMsg> EventBus::pop_alert() {
  if (alerts_.empty()) return std::nullopt;
  auto out = std::move(alerts_.front());
  alerts_.pop();
  return out;
}

void EventBus::publish_user_action(UserActionMsg msg) {
  actions_.push(std::move(msg));
}

std::optional<UserActionMsg> EventBus::pop_user_action() {
  if (actions_.empty()) return std::nullopt;
  auto out = std::move(actions_.front());
  actions_.pop();
  return out;
}

void EventBus::publish_state_sync(HmiStateSyncMsg msg) {
  states_.push(std::move(msg));
}

std::optional<HmiStateSyncMsg> EventBus::pop_state_sync() {
  if (states_.empty()) return std::nullopt;
  auto out = std::move(states_.front());
  states_.pop();
  return out;
}

}  // namespace ivi::ipc
