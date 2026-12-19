#!/bin/sh
# tools/package.sh [outdir]: same as `python3 tools/release.py [outdir]` (see that file for inputs and checks).
exec python3 "$(dirname "$0")/release.py" "$@"
