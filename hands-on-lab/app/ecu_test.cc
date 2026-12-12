#include <cassert>
#include "math/fixed_point.h"

int main() {
  assert(ecu::math::clamp_torque_nm(420, 350) == 350);
  assert(ecu::math::clamp_torque_nm(-10, 350) == 0);
  assert(ecu::math::clamp_torque_nm(120, 350) == 120);
  return 0;
}
