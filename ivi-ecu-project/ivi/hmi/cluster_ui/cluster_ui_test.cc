#include <cassert>
#include "ivi/hmi/cluster_ui/cluster_ui.h"

int main() {
  ivi::ipc::EventBus bus;
  bus.publish_state_sync({26, 21, true, true, "climate_updated"});
  ivi::hmi::ClusterUi ui;
  assert(ui.render_pending(bus) == 1);
  assert(ui.tire_pressure_psi() == 26);
  assert(ui.climate_target_c() == 21);
  assert(ui.tpms_lamp_on());
  return 0;
}
