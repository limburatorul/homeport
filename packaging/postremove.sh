#!/bin/sh
# The tiles and stacks in /var/lib/homeport stay after removal; only a Debian/Ubuntu purge deletes them.
if [ -d /run/systemd/system ]; then systemctl daemon-reload >/dev/null 2>&1 || true; fi
if [ "$1" = purge ]; then rm -rf /var/lib/homeport /etc/homeport; fi
exit 0
