# Legacy Make build for Day 2 Make-vs-Bazel parity practice
CXX ?= g++
CXXFLAGS := -std=c++17 -O2 -I.

all: build/ecu_sim

build/ecu_sim: app/main.cc math/fixed_point.cc math/fixed_point.h
	@mkdir -p build
	$(CXX) $(CXXFLAGS) app/main.cc math/fixed_point.cc -o build/ecu_sim

clean:
	rm -rf build
