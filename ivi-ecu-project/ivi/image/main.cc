#include <iostream>
#include "ivi/daemons/action_daemon/action_daemon.h"
#include "ivi/daemons/alert_daemon/alert_daemon.h"
#include "ivi/hal/sensor_bridge.h"
#include "ivi/hmi/cluster_ui/cluster_ui.h"
#include "ivi/hmi/popup_overlay/popup_overlay.h"
#include "ivi/image/build_info.h"
#include "ivi/ipc/event_bus.h"

int main() {
  ivi::hal::SensorBridge hal;
  ivi::ipc::EventBus bus;
  ivi::daemons::AlertDaemon alert_daemon;
  ivi::daemons::ActionDaemon action_daemon;
  ivi::hmi::ClusterUi cluster;
  ivi::hmi::PopupOverlay popup;

  std::cout << "=== " << ivi::image::ivi_build_label() << " ===\n";
  std::cout << "Sensor HAL Driver: " << hal.driver_name() << "\n";

  // 1. External CAN sensor drops rear-left tire to 26 PSI -> alert_daemon emits popup
  hal.inject_tire_pressure(26);
  alert_daemon.poll_and_publish(hal, bus);

  // 2. Both HMI components receive state + popup over IPC event bus
  popup.pull_alerts(bus);
  cluster.render_pending(bus);
  std::cout << "[Popup Overlay] " << popup.banner_text() << "\n";
  std::cout << "[Cluster UI]    " << cluster.status_line() << "\n";

  // 3. Driver taps Acknowledge + Set Climate 21C -> action_daemon handles in backend
  popup.tap_acknowledge(bus);
  popup.tap_set_climate(bus, 21);
  action_daemon.process_pending(hal, bus);
  cluster.render_pending(bus);
  std::cout << "[After Tap]     Popup=" << popup.banner_text()
            << " | " << cluster.status_line() << "\n";
  return 0;
}
