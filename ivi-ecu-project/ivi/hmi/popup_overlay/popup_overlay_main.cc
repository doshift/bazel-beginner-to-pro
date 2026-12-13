#include <iostream>
#include "ivi/hmi/popup_overlay/popup_overlay.h"

int main() {
  ivi::ipc::EventBus bus;
  bus.publish_alert({ivi::idl::AlertCode::kTIRE_PRESSURE_LOW, 26, "Tire Pressure Low (<30 PSI)", "WARNING", true});
  ivi::hmi::PopupOverlay overlay;
  overlay.pull_alerts(bus);
  std::cout << "[popup_overlay] " << overlay.banner_text() << "\n";
  return 0;
}
