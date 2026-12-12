#include "math/fixed_point.h"

namespace ecu::math {
int clamp_torque_nm(int requested, int max_limit) {
  if (requested < 0) return 0;
  if (requested > max_limit) return max_limit;
  return requested;
}
}
