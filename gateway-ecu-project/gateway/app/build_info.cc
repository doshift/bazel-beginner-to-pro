#include "gateway/app/build_info.h"

namespace gateway::app {

const char* gateway_build_label() {
#ifdef BUILD_EMBED_LABEL
  return "gateway_ecu (stamped release build)";
#else
  return "gateway_ecu (hermetic dev build — pass --stamp for release metadata)";
#endif
}

}  // namespace gateway::app
