#include "ivi/daemons/action_daemon/action_daemon.h"
#include "idl/ivi_events.h"

namespace ivi::daemons {

int ActionDaemon::process_pending(ivi::hal::SensorBridge& hal, ivi::ipc::EventBus& bus) {
  int applied = 0;
  while (const auto act = bus.pop_user_action()) {
    std::string note;
    if (act->code == ivi::idl::ActionCode::kACK_ALERT) {
      note = "alert_acknowledged";
      ++applied;
    } else if (act->code == ivi::idl::ActionCode::kSET_CLIMATE) {
      if (act->param_value < ivi::idl::kClimateMinC || act->param_value > ivi::idl::kClimateMaxC) {
        ++rejected_;
        continue;
      }
      hal.set_climate_target(act->param_value);
      note = "climate_updated";
      ++applied;
    } else if (act->code == ivi::idl::ActionCode::kTOGGLE_ECO_MODE) {
      const bool next = !hal.read_sensors().eco_mode;
      hal.set_eco_mode(next);
      note = next ? "eco_on" : "eco_off";
      ++applied;
    }

    const auto s = hal.read_sensors();
    bus.publish_state_sync({
        s.tire_pressure_psi,
        s.climate_target_c,
        s.eco_mode,
        s.tire_pressure_psi < ivi::idl::kTireLowThresholdPsi,
        note,
    });
  }
  return applied;
}

}  // namespace ivi::daemons
