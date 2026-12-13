#include "ivi/hmi/cluster_ui/cluster_ui.h"
#include <sstream>

namespace ivi::hmi {

int ClusterUi::render_pending(ivi::ipc::EventBus& bus) {
  int frames = 0;
  while (const auto msg = bus.pop_state_sync()) {
    state_ = *msg;
    ++frames;
  }
  return frames;
}

std::string ClusterUi::status_line() const {
  std::ostringstream oss;
  oss << "Tire=" << state_.tire_pressure_psi << " PSI"
      << " | TPMS=" << (state_.tpms_warning_lamp ? "WARN" : "OK")
      << " | Climate=" << state_.climate_target_c << "C"
      << " | Eco=" << (state_.eco_mode ? "ON" : "OFF");
  return oss.str();
}

}  // namespace ivi::hmi
