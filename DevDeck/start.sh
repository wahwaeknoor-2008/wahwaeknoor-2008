#!/bin/bash
# Run in Terminal with "bash start.sh". All packages stay in this folder.
set -eu
cd "$(dirname "$0")"
if ! command -v python3 >/dev/null; then
  echo 'Install Python 3 for macOS from https://www.python.org/downloads/macos/ and try again.'
  exit 1
fi
if [ ! -x .venv/bin/python ]; then
  python3 -m venv .venv
fi
if ! .venv/bin/python -c 'import psutil, serial.tools.list_ports' >/dev/null 2>&1; then
  .venv/bin/python -m pip install --disable-pip-version-check -r requirements.txt
fi
exec .venv/bin/python -u monitor.py "$@"
