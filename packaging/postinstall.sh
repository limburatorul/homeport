#!/bin/sh
# Runs after installing and after every upgrade (deb, rpm and Arch).
set -e
ENV=/etc/homeport/homeport.env
mkdir -p /var/lib/homeport
chmod 700 /var/lib/homeport

# A first install gets a password of its own, so containers can be managed at once. It stays in $ENV.
NEWPW=
if ! grep -q '^ADMIN_PASSWORD=.' "$ENV"; then
  NEWPW=$(head -c 30 /dev/urandom | base64 | tr -d '/+=\n' | head -c 20)
  if grep -q '^ADMIN_PASSWORD=' "$ENV"; then sed -i "s/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=$NEWPW/" "$ENV"
  else echo "ADMIN_PASSWORD=$NEWPW" >> "$ENV"; fi
fi
chmod 600 "$ENV"

# Without systemd running (a container, a chroot) there is nothing to start.
if [ -d /run/systemd/system ]; then
  systemctl daemon-reload
  # Fedora and Arch install Docker without starting it.
  systemctl enable --now docker.service >/dev/null 2>&1 || true
  systemctl enable homeport.service >/dev/null 2>&1
  systemctl restart homeport.service
fi

PORT=$(sed -n 's/^PORT=\([0-9]*\).*/\1/p' "$ENV"); PORT=${PORT:-3000}
IP=$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p')
echo
echo "Homeport is at http://${IP:-this-server}:$PORT"
if [ -n "$NEWPW" ]; then
  echo "Its password: $NEWPW"
  echo "(kept in $ENV; change it there, then: sudo systemctl restart homeport)"
fi
echo
