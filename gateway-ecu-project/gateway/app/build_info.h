#pragma once

namespace gateway::app {

// Populated by isolated linkstamp (build_info.cc) so compiled .o files stay 100% cacheable!
const char* gateway_build_label();

}  // namespace gateway::app
