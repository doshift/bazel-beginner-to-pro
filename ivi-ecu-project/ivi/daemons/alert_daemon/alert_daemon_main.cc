#include <iostream>
#include "ivi/daemons/alert_daemon/alert_daemon.h"

int main() {
  ivi::hal::SensorBridge hal;
  hal.inject_tire_pressure(26);
  ivi::ipc::EventBus bus;
  ivi::daemons::AlertDaemon daemon;
  const int count = daemon.poll_and_publish(hal, bus);
  std::cout << "[alert_daemon] driver=" << hal.driver_name()
            << " emitted=" << count << "\n";
  return 0;
}
