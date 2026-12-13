#pragma once
#include <cstdint>
#include <vector>

#include "gateway/hal/bus_interface.h"

namespace gateway::codecs {

struct CanonicalSignal {
  uint16_t value_primary;    // e.g. torque Nm or vehicle speed km/h
  uint16_t value_secondary;  // e.g. RPM or brake pressure bar
};

// Pack/unpack CAN-FD 4-byte little-endian frames (Powertrain & Body ECUs)
std::vector<uint8_t> encode_can_signal(const CanonicalSignal& sig);
CanonicalSignal decode_can_signal(const std::vector<uint8_t>& payload);

// Pack/unpack Automotive Ethernet SOME/IP header (4-byte service/method + 4-byte payload)
std::vector<uint8_t> encode_someip_packet(uint32_t service_id, const CanonicalSignal& sig);
CanonicalSignal decode_someip_packet(const std::vector<uint8_t>& payload);

// Translate payload bytes between heterogeneous ECU buses (e.g., CAN-FD <-> SOME/IP)
std::vector<uint8_t> translate_payload(
    gateway::idl::BusKind src_bus,
    gateway::idl::BusKind dst_bus,
    uint32_t dst_msg_id,
    const std::vector<uint8_t>& src_payload);

}  // namespace gateway::codecs
