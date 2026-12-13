#include "ivi/image/build_info.h"

namespace ivi::image {

const char* ivi_build_label() {
#ifdef BUILD_EMBED_LABEL
  return "ivi_ecu (stamped release image)";
#else
  return "ivi_ecu (hermetic dev build — pass --stamp for release metadata)";
#endif
}

}  // namespace ivi::image
