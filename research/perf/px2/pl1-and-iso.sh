#!/bin/bash
# PX2: ?pl1 on/off cost, then the texture-per-cycle scene isolation, as one heavy-lock job (they must not overlap).
cd "$(dirname "$0")/../../.."
bash research/perf/px2/pl1.sh
bash research/perf/px2/rotate-iso.sh
