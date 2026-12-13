#include <cassert>
#include <iostream>
#include "ivi/daemons/action_daemon/action_daemon.h"
#include "ivi/daemons/alert_daemon/alert_daemon.h"
#include "ivi/hal/sensor_bridge.h"
#include "ivi/hmi/cluster_ui/cluster_ui.h"
#include "ivi/hmi/popup_overlay/popup_overlay.h"
#include "ivi/ipc/event_bus.h"

int main() {
  ivi::hal::SensorBridge hal;
  ivi::ipc::EventBus bus;
  ivi::daemons::AlertDaemon alert_daemon;
  ivi::daemons::ActionDaemon action_daemon;
  ivi::hmi::ClusterUi cluster;
  ivi::hmi::PopupOverlay popup;

  // 1. External sensor drops tire pressure to 26 PSI -> alert_daemon raises popup
  hal.inject_tire_pressure(26);
  assert(alert_daemon.poll_and_publish(hal, bus) == 1);
  assert(popup.pull_alerts(bus) == 1);
  assert(popup.has_visible_popup());
  assert(popup.banner_text().find("26") != std::string::npos);

  // 2. Driver acknowledges alert and taps Set Climate 21C -> action_daemon handles it
  popup.tap_acknowledge(bus);
  popup.tap_set_climate(bus, 21);
  assert(action_daemon.process_pending(hal, bus) == 2);
  assert(!popup.has_visible_popup());

  // 3. Out-of-range driver tap (99C) is rejected by action_daemon
  popup.tap_set_climate(bus, 99);
  assert(action_daemon.process_pending(hal, bus) == 0);
  assert(action_daemon.rejected_count() == 1);

  // 4. Cluster UI renders final state: 26 PSI + TPMS warn lamp + 21C climate
  assert(cluster.render_pending(bus) >= 1);
  assert(cluster.tire_pressure_psi() == 26);
  assert(cluster.climate_target_c() == 21);
  assert(cluster.tpms_lamp_on());

  std::cout << "[PASS] ivi_e2e_sil_test (Sensor 26 PSI -> AlertDaemon -> PopupOverlay -> ActionDaemon -> ClusterUi)\n";
  return 0;
}
