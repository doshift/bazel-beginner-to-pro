#pragma once
#include <optional>
#include <queue>
#include <string>
#include "idl/ivi_events.h"

namespace ivi::ipc {

struct SensorAlertMsg {
  ivi::idl::AlertCode code;
  int measured_value = 0;
  std::string title;
  std::string severity;
  bool active = true;
};

struct UserActionMsg {
  ivi::idl::ActionCode code;
  int param_value = 0;
};

struct HmiStateSyncMsg {
  int tire_pressure_psi = 34;
  int climate_target_c = 22;
  bool eco_mode = false;
  bool tpms_warning_lamp = false;
  std::string last_action_note;
};

class EventBus {
 public:
  void publish_alert(SensorAlertMsg msg);
  std::optional<SensorAlertMsg> pop_alert();

  void publish_user_action(UserActionMsg msg);
  std::optional<UserActionMsg> pop_user_action();

  void publish_state_sync(HmiStateSyncMsg msg);
  std::optional<HmiStateSyncMsg> pop_state_sync();

 private:
  std::queue<SensorAlertMsg> alerts_;
  std::queue<UserActionMsg> actions_;
  std::queue<HmiStateSyncMsg> states_;
};

}  // namespace ivi::ipc
