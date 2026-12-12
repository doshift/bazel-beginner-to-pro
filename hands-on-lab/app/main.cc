#include <iostream>
#include "math/fixed_point.h"

int main() {
  int torque = ecu::math::clamp_torque_nm(420, 350);
  std::cout << "ECU Safe Torque Output: " << torque << " Nm\n";
  return 0;
}
