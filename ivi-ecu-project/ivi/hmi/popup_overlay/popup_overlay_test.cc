#include <cassert>
#include "ivi/hmi/popup_overlay/popup_overlay.h"

int main() {
  ivi::ipc::EventBus bus;
  bus.publish_alert({ivi::idl::AlertCode::kTIRE_PRESSURE_LOW, 26, "Tire Pressure Low (<30 PSI)", "WARNING", true});

  ivi::hmi::PopupOverlay overlay;
  assert(overlay.pull_alerts(bus) == 1);
  assert(overlay.has_visible_popup());

  overlay.tap_acknowledge(bus);
  assert(!overlay.has_visible_popup());
  auto action = bus.pop_user_action();
  assert(action.has_value());
  assert(action->code == ivi::idl::ActionCode::kACK_ALERT);
  return 0;
}
