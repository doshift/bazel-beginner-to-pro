#pragma once

namespace ecu::math {
int clamp_torque_nm(int requested, int max_limit);
}
