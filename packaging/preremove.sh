#!/bin/sh
# Stops Homeport when the package is removed, not when it is upgraded (deb says "upgrade", rpm passes 1).
case "$1" in upgrade|1) exit 0 ;; esac
if [ -d /run/systemd/system ]; then
  systemctl disable --now homeport.service >/dev/null 2>&1 || true
fi
