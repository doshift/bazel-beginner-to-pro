#pragma once
#include <string>
#include "ivi/ipc/event_bus.h"

namespace ivi::hmi {

// HMI Component #1: renders instrument cluster gauges, warning lamps & climate card.
class ClusterUi {
 public:
  int render_pending(ivi::ipc::EventBus& bus);
  std::string status_line() const;

  int tire_pressure_psi() const { return state_.tire_pressure_psi; }
  int climate_target_c() const { return state_.climate_target_c; }
  bool tpms_lamp_on() const { return state_.tpms_warning_lamp; }

 private:
  ivi::ipc::HmiStateSyncMsg state_;
};

}  // namespace ivi::hmi
