# Homeport

Your home servers on one page: a tile for every app, Docker containers installed, updated, backed up and moved between servers from the browser. No YAML to write, no account, no telemetry.

**[Try the demo](https://protagonistlabs.app/homeport/demo/)** · [Website](https://protagonistlabs.app/homeport/) · [Devlog](https://protagonistlabs.wordpress.com/)

![Two servers side by side, with an app being moved from one to the other](docs/topology.png)

## What it does

- **Several servers, one page.** Homeport runs on each server; one of them shows them all. Drag an app onto another server and it moves there with its settings and files. The copy is compared with the original, and the old one is removed only once the new one runs.
- **Updates you can take back.** An app is backed up before its update. If the new version is no good, "Go back to before the update" returns the old one, with the data it had.
- **Backups.** Every night or on demand, the app and its database together, read back whole before they count. A copy can go to another of your servers by itself, and be restored there.
- **HTTPS and names.** `https://vaultwarden.myhome.duckdns.org` in place of `192.168.1.10:8222`, with a certificate browsers accept. Works with a free DuckDNS name or your own domain at Cloudflare. No port is opened on the router.
- **Messages on your phone** when an app goes down, a backup or an update fails, or the disk is almost full: ntfy, Discord or Telegram.
- **Help from Claude, or another AI app.** Homeport is an MCP server too, so an assistant can read the logs and find out why an app doesn't open. Only if you say so can it change anything.
- **A desktop app** for Windows and Linux that shows all your servers in one window and can install Homeport on a new one over SSH.
- **A store** with over 550 apps from four community stores in the CasaOS format. Your own Compose files work too.
- **It finds what you already run.** The first page is made of the containers it finds.
- **Addresses from your network** for containers that need one, over macvlan or ipvlan.
- English, Deutsch, Español, Français, Italiano, 日本語, Polski, Русский, Türkçe, 简体中文, 繁體中文. The translations have not been checked by native speakers; corrections are welcome.

## Install

On a Linux server with Docker, 64-bit x86 or ARM:

```sh
docker run -d --name homeport --restart unless-stopped \
  -p 3000:3000 -p 443:443 \
  -e ADMIN_PASSWORD='choose-a-password' \
  -v homeport-data:/app/data \
  -v /var/run/docker.sock:/var/run/docker.sock \
  ghcr.io/limburatorul/homeport
```

Then open `http://your-server:3000`. Leave `-p 443:443` out if you don't want HTTPS, or if something else has that port; Homeport can add it later by itself.

A Compose file, an address of its own on your network, a QNAP, and packages for Debian, Ubuntu, Fedora and Arch are on [the website](https://protagonistlabs.app/homeport/#install).

## Desktop app

[Download it](https://protagonistlabs.app/homeport/#desktop) for Windows, Debian, Ubuntu, Fedora or Arch. The app has the same pages as the web version, but no containers of its own: you add your servers to it, each with its Homeport's address and admin password. The tiles of a server come along when you add it. On Windows the app downloads its own new versions and asks before it installs one; on Linux you install the new package over the old one.

If a Linux server doesn't have Homeport yet, the app can put it there. Give it the server's address and a user that is root or may use sudo, with a password or a key file. It then:

1. shows the server's SSH key and asks if it is the right one, the first time;
2. installs Docker from the system's own packages, if it is missing (apt, dnf, pacman, zypper or apk);
3. starts Homeport in a container and adds the server to the app.

The sign-in details are used once and not kept. The list of servers, with their Homeport passwords, is encrypted with a key from Windows' data protection or the Linux keyring; on a Linux without a keyring, the key is in a file only you can read. HTTPS and names, messages and AI access are set on each server's own page, in a browser.

Red Hat, CentOS, Rocky and Alma don't have Docker in their own packages: [install it](https://docs.docker.com/engine/install/) first. A move from one server to another runs through the app, and so do copies of backups between servers, so keep it open meanwhile.

## HTTPS

In Settings, under HTTPS and names:

1. Get a free name on [duckdns.org](https://www.duckdns.org), or make a Cloudflare API token from the template "Edit zone DNS" for a domain you have there.
2. Paste the name and the token, check the server's address, press Turn on.

Homeport points `*.your-name` at the server's address at home and gets one Let's Encrypt certificate for all the names, by answering in DNS. The certificate names only `*.your-name`, so your apps don't appear in the public certificate logs.

If the names don't open, the router is probably hiding names that lead to an address at home (DNS rebind protection). Allow your name there, or use another DNS server on the device. Some apps answer only to names they know: Nextcloud wants the name in `trusted_domains`, Homepage in `HOMEPAGE_ALLOWED_HOSTS`.

On some servers, a QNAP among them, Docker keeps a container from the ports of the others. Homeport notices and starts a small helper, `homeport-door-…`, on the server's network. It has no rights and no access to Docker, lets only Homeport through, and is removed when Homeport stops or HTTPS is turned off.

## AI access

In Settings, under **AI access**, make a key. The page gives the command that adds it to Claude Code; other apps that speak MCP over HTTP need the address, `http://<server>:3000/mcp`, and the key in the header `Authorization: Bearer <key>`.

- A key looks: containers, logs, options, tiles, the server. One made with "May also change things" also starts, stops, updates and backs up containers, changes their options and edits the tiles.
- No key installs, deletes, restores or moves a container, changes its folders or ports, or touches Homeport itself.
- Passwords and keys in the options are hidden, told apart by their names, so one under an unusual name can slip through. The logs are shown as they are, and what the assistant reads goes to the company that runs it.
- Each change is written in Homeport's own log with the key's name. Remove a key and it stops working at once.
- It covers the server it was made on, not the others managed from the same page.

## Security

- Homeport uses the Docker socket, which is the same as root on the server. Keep it on your own network.
- Looking is open to your network. Everything that changes something, and logs and settings, asks for `ADMIN_PASSWORD`. Without one, containers can't be touched, but anyone on your network can edit the tiles.
- The passwords of the other servers, the DNS token and the certificate's key are kept in the data folder, readable only by root. Backups hold the apps' settings, passwords included.

Found a security problem? Please report it [privately](https://github.com/limburatorul/homeport/security/advisories/new).

## How it is made

One file of Node.js without dependencies (`server.js`) and one page (`public/index.html`). To run it from the sources:

```sh
node server.js        # http://localhost:3000, needs Node 18.15 or newer
node test.js
docker build -t homeport .
```

The desktop app is in `desktop`: Electron around the same `server.js` and page, and [ssh2](https://github.com/mscdex/ssh2) for the installs.

```sh
cd desktop
npm install && npx electron --version   # the second downloads Electron
npm start
npm test
npm run win           # the Windows installer, in dist
npm run linux         # then nfpm pkg -f nfpm.yaml -p deb (or rpm, archlinux)
```

Translations are in `public/lang`, one file a language, with the English text as the key.

## What it doesn't do

One password, no users and roles. No Kubernetes, no Swarm. Access lists (ACLs) of files are not copied when an app is moved. ARM images are built, but have not been tried on a device yet.

## License

[AGPL-3.0](LICENSE). Homeport is made by [Protagonist Labs](https://protagonistlabs.app).
