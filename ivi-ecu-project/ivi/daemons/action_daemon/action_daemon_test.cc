#include <cassert>
#include "ivi/daemons/action_daemon/action_daemon.h"

int main() {
  ivi::hal::SensorBridge hal;
  ivi::ipc::EventBus bus;
  ivi::daemons::ActionDaemon daemon;

  // Out-of-range climate request must be rejected cleanly
  bus.publish_user_action({ivi::idl::ActionCode::kSET_CLIMATE, 99});
  assert(daemon.process_pending(hal, bus) == 0);
  assert(daemon.rejected_count() == 1);

  // Valid driver tap updates vehicle climate target
  bus.publish_user_action({ivi::idl::ActionCode::kSET_CLIMATE, 21});
  assert(daemon.process_pending(hal, bus) == 1);
  assert(hal.read_sensors().climate_target_c == 21);
  return 0;
}
