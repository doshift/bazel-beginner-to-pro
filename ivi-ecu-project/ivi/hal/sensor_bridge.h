#pragma once
#include <string>

namespace ivi::hal {

struct VehicleSensorState {
  int tire_pressure_psi = 34;
  int engine_temp_c = 88;
  bool driver_door_open = false;
  int climate_target_c = 22;
  bool eco_mode = false;
};

class SensorBridge {
 public:
  explicit SensorBridge(VehicleSensorState initial = {}) : state_(initial) {}

  std::string driver_name() const;
  VehicleSensorState read_sensors() const { return state_; }

  void inject_tire_pressure(int psi) { state_.tire_pressure_psi = psi; }
  void inject_engine_temp(int temp_c) { state_.engine_temp_c = temp_c; }
  void inject_door_open(bool open) { state_.driver_door_open = open; }

  void set_climate_target(int temp_c) { state_.climate_target_c = temp_c; }
  void set_eco_mode(bool enabled) { state_.eco_mode = enabled; }

 private:
  VehicleSensorState state_;
};

}  // namespace ivi::hal
