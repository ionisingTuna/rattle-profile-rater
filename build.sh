#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
: "${RATTLE_BIN:?Set RATTLE_BIN to the Rattle compiler}"
: "${RATTLE_LIB:?Set RATTLE_LIB to the directory containing standard library artifacts}"
args=()
for name in core os access heap global alloc std; do
  for ext in rti rto rtc rtb rtg rts; do
    if [[ ! -r "$RATTLE_LIB/$name.$ext" ]]; then
      printf 'Missing standard library asset: %s\n' "$RATTLE_LIB/$name.$ext" >&2
      exit 1
    fi
  done
  args+=("$name=$RATTLE_LIB/$name.rti")
done
mkdir -p build
"$RATTLE_BIN" build --unproved --crate-name profile_signal --output build/profile-signal \
  --library-crates core,os,access,heap,global,alloc,std "${args[@]}" \
  profile_signal=main.rt,core,std
