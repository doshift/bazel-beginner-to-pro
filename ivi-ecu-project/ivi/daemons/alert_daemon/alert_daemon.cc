#include "ivi/daemons/alert_daemon/alert_daemon.h"
#include "idl/ivi_events.h"

#ifndef IVI_POPUP_FILTER_ENABLED
#define IVI_POPUP_FILTER_ENABLED 1
#endif

namespace ivi::daemons {

bool AlertDaemon::popup_dedup_enabled() {
  return IVI_POPUP_FILTER_ENABLED != 0;
}

int AlertDaemon::poll_and_publish(const ivi::hal::SensorBridge& hal, ivi::ipc::EventBus& bus) {
  const auto sensors = hal.read_sensors();
  int emitted = 0;

  if (sensors.tire_pressure_psi < ivi::idl::kTireLowThresholdPsi) {
    if (!popup_dedup_enabled() || !last_tire_psi_alerted_) {
      const auto* spec = ivi::idl::find_alert_spec(ivi::idl::AlertCode::kTIRE_PRESSURE_LOW);
      bus.publish_alert({
          ivi::idl::AlertCode::kTIRE_PRESSURE_LOW,
          sensors.tire_pressure_psi,
          spec ? std::string(spec->title) : "Tire Pressure Low",
          spec ? std::string(spec->severity) : "WARNING",
          true,
      });
      last_tire_psi_alerted_ = true;
      ++emitted;
    }
  } else {
    last_tire_psi_alerted_ = false;
  }

  if (sensors.engine_temp_c > ivi::idl::kEngineOverheatThresholdC) {
    if (!popup_dedup_enabled() || !last_overheat_alerted_) {
      const auto* spec = ivi::idl::find_alert_spec(ivi::idl::AlertCode::kENGINE_OVERHEAT);
      bus.publish_alert({
          ivi::idl::AlertCode::kENGINE_OVERHEAT,
          sensors.engine_temp_c,
          spec ? std::string(spec->title) : "Coolant Overheat",
          spec ? std::string(spec->severity) : "CRITICAL",
          true,
      });
      last_overheat_alerted_ = true;
      ++emitted;
    }
  } else {
    last_overheat_alerted_ = false;
  }

  bus.publish_state_sync({
      sensors.tire_pressure_psi,
      sensors.climate_target_c,
      sensors.eco_mode,
      sensors.tire_pressure_psi < ivi::idl::kTireLowThresholdPsi,
      "sensor_poll",
  });
  return emitted;
}

}  // namespace ivi::daemons
