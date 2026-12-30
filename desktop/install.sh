# Puts Homeport on this machine, run as root by the desktop app over SSH (ssh.js). Lines that start with @@ are for the
# app: "@@step what is happening", "@@fail code detail", "@@done". The rest is shown as it is.
# Its settings come on standard input, not as arguments, which every user of the machine could read.
fail() { echo "@@fail $*"; exit 1; }
PORT=3000 ADMIN_PASSWORD=
while IFS= read -r l; do
  case $l in
    homeport-port=*) PORT=${l#homeport-port=} ;;
    homeport-pass=*) ADMIN_PASSWORD=${l#homeport-pass=} ;;
    homeport-go) break ;;
  esac
done
[ -n "$ADMIN_PASSWORD" ] || fail input
case $PORT in '' | *[!0-9]*) fail input ;; esac
export ADMIN_PASSWORD
IMAGE=ghcr.io/limburatorul/homeport

[ "$(uname -s)" = Linux ] || fail linux
case $(uname -m) in x86_64 | aarch64 | arm64) ;; *) fail arch "$(uname -m)" ;; esac

if ! command -v docker >/dev/null 2>&1; then
  echo '@@step Installing Docker…'
  # from the system's own packages, so its own updates keep it up to date
  if command -v apt-get >/dev/null 2>&1; then
    export DEBIAN_FRONTEND=noninteractive
    apt-get -o DPkg::Lock::Timeout=120 update && apt-get -o DPkg::Lock::Timeout=120 install -y docker.io
  elif command -v dnf >/dev/null 2>&1; then dnf install -y moby-engine
  elif command -v pacman >/dev/null 2>&1; then pacman -S --noconfirm --needed docker
  elif command -v zypper >/dev/null 2>&1; then zypper --non-interactive install docker
  elif command -v apk >/dev/null 2>&1; then apk add docker
  fi 2>&1
  hash -r
  command -v docker >/dev/null 2>&1 || fail nodocker
fi
docker --version 2>&1 | grep -qi podman && fail podman
if ! docker info >/dev/null 2>&1; then
  echo '@@step Starting Docker…'
  if [ -d /run/systemd/system ]; then systemctl enable --now docker
  elif command -v rc-service >/dev/null 2>&1; then rc-update add docker default; rc-service docker start
  else service docker start
  fi 2>&1
  n=0
  until docker info >/dev/null 2>&1; do n=$((n + 1)); [ $n -lt 30 ] || fail docker "$(docker info 2>&1 | tail -n 1)"; sleep 1; done
fi

# One that is here already is left alone, whatever it is called.
old=$(docker ps -a --format '{{.Names}} {{.Image}}' | awk '$1 == "homeport" || $2 ~ /(^|\/)limburatorul\/homeport(:|@|$)/ { print $1; exit }')
if [ -n "$old" ]; then
  fail exists "$(docker port "$old" 3000/tcp 2>/dev/null | sed -n '1s/.*://p')"
fi

busy() { cat /proc/net/tcp /proc/net/tcp6 2>/dev/null | awk -v p="$(printf ':%04X$' "$1")" '$2 ~ p && $4 == "0A" { f = 1 } END { exit !f }'; }
busy "$PORT" && fail port "$PORT"

echo '@@step Downloading Homeport…'
docker pull $IMAGE 2>&1 || fail pull

echo '@@step Starting Homeport…'
set -- -p "$PORT:3000"
[ "$PORT" = 443 ] || busy 443 || set -- "$@" -p 443:443
# where SELinux guards the Docker socket, a container only reaches it when it says so
[ "$(getenforce 2>/dev/null)" = Enforcing ] && set -- "$@" --security-opt label=disable
start() {
  docker run -d --name homeport --restart unless-stopped "$@" -e ADMIN_PASSWORD \
    -v homeport-data:/app/data -v /var/run/docker.sock:/var/run/docker.sock $IMAGE 2>&1 && return
  docker rm -f homeport >/dev/null 2>&1 # made, but not started
  return 1
}
# Another container can hold a port without it showing above; 443 can do without.
start "$@" || { [ $# -gt 2 ] && start -p "$PORT:3000"; } || fail run
sleep 2
if [ "$(docker inspect -f '{{.State.Running}} {{.RestartCount}}' homeport 2>/dev/null)" != 'true 0' ]; then
  docker logs --tail 20 homeport 2>&1
  fail run
fi
echo '@@done'
