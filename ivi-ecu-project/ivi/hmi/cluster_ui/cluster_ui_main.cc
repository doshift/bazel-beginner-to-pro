#include <iostream>
#include "ivi/hmi/cluster_ui/cluster_ui.h"

int main() {
  ivi::ipc::EventBus bus;
  bus.publish_state_sync({26, 21, false, true, "tpms_warn"});
  ivi::hmi::ClusterUi ui;
  ui.render_pending(bus);
  std::cout << "[cluster_ui] " << ui.status_line() << "\n";
  return 0;
}
