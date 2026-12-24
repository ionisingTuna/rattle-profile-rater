#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"

if [[ -n ${RATTLE_HOME:-} ]]; then
  RATTLE_BIN=${RATTLE_BIN:-$RATTLE_HOME/bin/rattle}
  RATTLE_LIB=${RATTLE_LIB:-$RATTLE_HOME/lib}
fi
if [[ -z ${RATTLE_BIN:-} || -z ${RATTLE_LIB:-} ]]; then
  cat >&2 <<'HELP'
Set RATTLE_HOME to the absolute path of an extracted Rattle toolchain, with
bin/rattle and lib/*.rt* inside it. For a custom build, set RATTLE_BIN and
RATTLE_LIB to absolute paths instead.

This project was tested on x86-64 Linux with upstream revision 3237c1496.
Upstream source: https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle#building-from-source
An unofficial archive with the compiler and library is available at:
https://github.com/midagedev/rattle-wasm-llvm/releases/tag/rattle-3237c1496
Review any third-party archive before running it. See the independent compiler
checksum reports at https://github.com/anthropics/rattle/issues/13.

After building, run ./build/profile-signal and open http://127.0.0.1:4317/.
HELP
  exit 1
fi
if [[ ! -f $RATTLE_BIN || ! -x $RATTLE_BIN ]]; then
  printf 'Rattle compiler not found or not executable: %s\n' "$RATTLE_BIN" >&2
  exit 1
fi
if [[ ! -d $RATTLE_LIB ]]; then
  printf 'Rattle standard library directory not found: %s\n' "$RATTLE_LIB" >&2
  exit 1
fi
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
