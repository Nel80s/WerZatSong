#!/bin/sh
# Updates WerZatSong to the newest version, after asking.
# Linux and macOS: ./update-werzatsong.sh (or sh update-werzatsong.sh)
cd "$(dirname "$0")" || exit 1
exec node scripts/update.js "$@"
