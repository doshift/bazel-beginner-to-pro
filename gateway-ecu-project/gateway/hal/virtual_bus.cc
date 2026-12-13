#include "gateway/hal/bus_interface.h"

namespace gateway::hal {
namespace {

class VirtualSilBusDriver final : public IBusDriver {
 public:
  const char* driver_name() const override { return "VirtualSilBus(HostLoopback)"; }

  bool transmit(const RawFrame& frame) override {
    tx_log_.push_back(frame);
    return true;
  }

  std::vector<RawFrame> transmitted_frames() const override { return tx_log_; }
  void clear() override { tx_log_.clear(); }

 private:
  std::vector<RawFrame> tx_log_;
};

}  // namespace

IBusDriver& active_bus_driver() {
  static VirtualSilBusDriver driver;
  return driver;
}

}  // namespace gateway::hal
