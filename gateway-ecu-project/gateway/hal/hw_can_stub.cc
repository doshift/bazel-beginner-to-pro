#include "gateway/hal/bus_interface.h"

namespace gateway::hal {
namespace {

// Selected automatically when building with --config=embedded (--platforms=//platforms:gw_arm_r52_sim).
class ArmR52FlexCanDriver final : public IBusDriver {
 public:
  const char* driver_name() const override { return "ArmR52FlexCAN_EthMAC(HardwareStub)"; }

  bool transmit(const RawFrame& frame) override {
    // In production: writes frame into FlexCAN / Ethernet DMA TX ring buffer.
    tx_ring_.push_back(frame);
    return true;
  }

  std::vector<RawFrame> transmitted_frames() const override { return tx_ring_; }
  void clear() override { tx_ring_.clear(); }

 private:
  std::vector<RawFrame> tx_ring_;
};

}  // namespace

IBusDriver& active_bus_driver() {
  static ArmR52FlexCanDriver driver;
  return driver;
}

}  // namespace gateway::hal
