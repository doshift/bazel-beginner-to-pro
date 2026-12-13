#include <cassert>
#include "ivi/daemons/alert_daemon/alert_daemon.h"

int main() {
  ivi::hal::SensorBridge hal;
  ivi::ipc::EventBus bus;
  ivi::daemons::AlertDaemon daemon;

  // Healthy state emits 0 alerts
  assert(daemon.poll_and_publish(hal, bus) == 0);

  // Drop tire pressure to 26 PSI -> emits TIRE_PRESSURE_LOW alert
  hal.inject_tire_pressure(26);
  assert(daemon.poll_and_publish(hal, bus) == 1);
  auto msg = bus.pop_alert();
  assert(msg.has_value());
  assert(msg->measured_value == 26);

  // Deduplication suppresses duplicate popup while fault persists
  const int second = daemon.poll_and_publish(hal, bus);
  assert(ivi::daemons::AlertDaemon::popup_dedup_enabled() ? second == 0 : second == 1);
  return 0;
}
