#include <iostream>
#include "ivi/daemons/action_daemon/action_daemon.h"

int main() {
  ivi::hal::SensorBridge hal;
  ivi::ipc::EventBus bus;
  bus.publish_user_action({ivi::idl::ActionCode::kSET_CLIMATE, 21});
  ivi::daemons::ActionDaemon daemon;
  const int applied = daemon.process_pending(hal, bus);
  std::cout << "[action_daemon] applied=" << applied
            << " climate=" << hal.read_sensors().climate_target_c << "C\n";
  return 0;
}
