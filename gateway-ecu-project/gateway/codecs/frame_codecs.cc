#include "gateway/codecs/frame_codecs.h"

namespace gateway::codecs {

std::vector<uint8_t> encode_can_signal(const CanonicalSignal& sig) {
  return {
      static_cast<uint8_t>(sig.value_primary & 0xFF),
      static_cast<uint8_t>((sig.value_primary >> 8) & 0xFF),
      static_cast<uint8_t>(sig.value_secondary & 0xFF),
      static_cast<uint8_t>((sig.value_secondary >> 8) & 0xFF),
  };
}

CanonicalSignal decode_can_signal(const std::vector<uint8_t>& payload) {
  if (payload.size() < 4) return {0, 0};
  uint16_t p = static_cast<uint16_t>(payload[0]) | (static_cast<uint16_t>(payload[1]) << 8);
  uint16_t s = static_cast<uint16_t>(payload[2]) | (static_cast<uint16_t>(payload[3]) << 8);
  return {p, s};
}

std::vector<uint8_t> encode_someip_packet(uint32_t service_id, const CanonicalSignal& sig) {
  // Big-endian SOME/IP 4-byte header + 4-byte big-endian signal payload
  return {
      static_cast<uint8_t>((service_id >> 24) & 0xFF),
      static_cast<uint8_t>((service_id >> 16) & 0xFF),
      static_cast<uint8_t>((service_id >> 8) & 0xFF),
      static_cast<uint8_t>(service_id & 0xFF),
      static_cast<uint8_t>((sig.value_primary >> 8) & 0xFF),
      static_cast<uint8_t>(sig.value_primary & 0xFF),
      static_cast<uint8_t>((sig.value_secondary >> 8) & 0xFF),
      static_cast<uint8_t>(sig.value_secondary & 0xFF),
  };
}

CanonicalSignal decode_someip_packet(const std::vector<uint8_t>& payload) {
  if (payload.size() < 8) return {0, 0};
  uint16_t p = (static_cast<uint16_t>(payload[4]) << 8) | static_cast<uint16_t>(payload[5]);
  uint16_t s = (static_cast<uint16_t>(payload[6]) << 8) | static_cast<uint16_t>(payload[7]);
  return {p, s};
}

std::vector<uint8_t> translate_payload(
    gateway::idl::BusKind src_bus,
    gateway::idl::BusKind dst_bus,
    uint32_t dst_msg_id,
    const std::vector<uint8_t>& src_payload) {
  CanonicalSignal sig = (src_bus == gateway::idl::BusKind::ETH_SOMEIP)
                            ? decode_someip_packet(src_payload)
                            : decode_can_signal(src_payload);

  if (dst_bus == gateway::idl::BusKind::ETH_SOMEIP) {
    return encode_someip_packet(dst_msg_id, sig);
  }
  return encode_can_signal(sig);
}

}  // namespace gateway::codecs
