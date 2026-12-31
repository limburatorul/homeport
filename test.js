const assert = require('node:assert');
const { fileWork, fileIn, filePath, toVolumes, firstName, tarRename, validPlan, due, openBackup, APPKEY, BFILE, inOrder, tarNames, retarget, ownFolder, serverUrl, FORWARD, hostOf, dataRoot, moveData, localAddrs, sameNet, movedTiles, byContainer, realWeb, placeTile, pictureType, valid, validSched, installSpec, demux, lanFromRoutes, webOf, fixCompose, plain, tarEntry, untar } = require('./server.js');

const app = { name: 'Jellyfin', url: 'http://10.0.0.2:8096' };
assert(valid({ title: 'x', wallpaper: '', apps: [app] }));
assert(valid({ title: 'x', wallpaper: 'https://example.com/a.jpg', apps: [{ ...app, color: '#aabbcc', group: 'Media' }] }));
assert(!valid({ title: 'x', wallpaper: '', apps: [{ ...app, url: 'javascript:alert(1)' }] }));
// An uploaded wallpaper is named by Homeport; anything else that isn't http(s) is refused.
assert(valid({ title: 'x', wallpaper: 'wallpaper?v=1797786047461', apps: [] }));
assert(!valid({ title: 'x', wallpaper: 'wallpaper?v=1;x', apps: [] }));
assert(!valid({ title: 'x', wallpaper: 'javascript:alert(1)', apps: [] }));
assert.equal(pictureType(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), 'image/jpeg');
assert.equal(pictureType(Buffer.from('89504e470d0a1a0a0000000d', 'hex')), 'image/png');
assert.equal(pictureType(Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')), 'image/webp');
assert.equal(pictureType(Buffer.from('\0\0\0\x1cftypavif', 'latin1')), 'image/avif');
assert.equal(pictureType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">')), null);
assert.equal(pictureType(Buffer.from('')), null);
assert(!valid({ title: 'x', wallpaper: 'javascript:x', apps: [] }));
assert(!valid({ title: 'x', wallpaper: '', apps: [{ ...app, color: 'red;}' }] }));
assert(!valid({ title: 'x', wallpaper: '', apps: [{ ...app, name: '  ' }] }));
assert(!valid(null));

const spec = installSpec({ image: 'lscr.io/linuxserver/sonarr', name: 'sonarr', ports: ['8989:8989', '53:53/udp'], volumes: ['/srv/sonarr:/config'], env: ['TZ=Europe/Bucharest'] });
assert.equal(spec.ref, 'lscr.io/linuxserver/sonarr:latest');
assert.deepEqual(spec.body.HostConfig.PortBindings, { '8989/tcp': [{ HostPort: '8989' }], '53/udp': [{ HostPort: '53' }] });
// A bind address is kept, so saving settings doesn't open a port that was local only.
assert.deepEqual(installSpec({ image: 'nginx', ports: ['127.0.0.1:3090:3000', '[::1]:53:53/udp'], volumes: [], env: [] }).body.HostConfig.PortBindings,
  { '3000/tcp': [{ HostPort: '3090', HostIp: '127.0.0.1' }], '53/udp': [{ HostPort: '53', HostIp: '::1' }] });
assert.throws(() => installSpec({ image: 'nginx', ports: ['999.1.1.1:80:80'], volumes: [], env: [] }));
assert.equal(installSpec({ image: 'localhost:5000/app', ports: [], volumes: [], env: [] }).ref, 'localhost:5000/app:latest');
assert.equal(installSpec({ image: 'nginx:1.27', ports: [], volumes: [], env: [] }).ref, 'nginx:1.27');
const bad = b => assert.throws(() => installSpec({ image: 'nginx', ports: [], volumes: [], env: [], ...b }));
bad({ image: 'nginx; rm -rf /' });
bad({ name: 'a b' });
bad({ name: 'x?force=1' });
bad({ ports: ['80'] });
bad({ env: ['NOEQUALS'] });
bad({ volumes: ['nocolon'] });

const lanSpec = installSpec({ image: 'nginx', ports: [], volumes: [], env: [], network: 'lan', ip: '192.168.1.50', restart: 'always' });
assert.deepEqual(lanSpec.body.NetworkingConfig.EndpointsConfig, { lan: { IPAMConfig: { IPv4Address: '192.168.1.50' } } });
assert.equal(lanSpec.body.HostConfig.NetworkMode, 'lan');
assert.equal(installSpec({ image: 'nginx', ports: [], volumes: [], env: [] }).body.HostConfig.NetworkMode, 'bridge');
bad({ network: 'bridge', ip: '192.168.1.50' });
bad({ network: 'lan', ip: '192.168.1.999' });
bad({ network: 'a b' });
bad({ restart: 'sometimes' });

const routes = 'Iface\tDestination\tGateway \tFlags\tRefCnt\tUse\tMetric\tMask\t\tMTU\tWindow\tIRTT\n'
  + 'eth0\t00000000\t01000A0A\t0003\t0\t0\t100\t00000000\t0\t0\t0\n'
  + 'docker0\t000011AC\t00000000\t0001\t0\t0\t0\t0000FFFF\t0\t0\t0\n'
  + 'eth0\t00000A0A\t00000000\t0001\t0\t0\t100\t00FFFFFF\t0\t0\t0\n';
assert.deepEqual(lanFromRoutes(routes), { parent: 'eth0', gateway: '10.10.0.1', subnet: '10.10.0.0/24' });
assert.deepEqual(lanFromRoutes('Iface\tDestination\n'), {});

const frame =(stream, text) => { const h = Buffer.alloc(8); h[0] = stream; h.writeUInt32BE(Buffer.byteLength(text), 4); return Buffer.concat([h, Buffer.from(text)]); };
assert.equal(demux(Buffer.concat([frame(1, 'out line\n'), frame(2, 'err line\n')])), 'out line\nerr line\n');
assert.equal(demux(Buffer.from('plain tty output, no frames\n')), 'plain tty output, no frames\n');
assert.equal(demux(Buffer.alloc(0)), '');
const lan = new Set(['lan']);
assert.deepEqual(webOf({ Ports: [{ PrivatePort: 53, PublicPort: 53, Type: 'udp' }, { PrivatePort: 9000, PublicPort: 9443, Type: 'tcp' }, { PrivatePort: 8000, PublicPort: 8000, Type: 'tcp' }] }, lan), { port: 8000, https: false });
// LinuxServer desktop apps: 3001 inside is the HTTPS page; Heimdall's 443 published as 444
assert.deepEqual(webOf({ Image: 'linuxserver/keepassxc:2.8.0', Ports: [{ PrivatePort: 3000, PublicPort: 3003, Type: 'tcp' }, { PrivatePort: 3001, PublicPort: 3004, Type: 'tcp' }] }, lan, '10.10.0.253'), { addr: '10.10.0.253', port: 3004, https: true });
assert.deepEqual(webOf({ Image: 'linuxserver/heimdall:2.8.6', Ports: [{ PrivatePort: 80, PublicPort: 80, Type: 'tcp' }, { PrivatePort: 443, PublicPort: 444, Type: 'tcp' }] }, lan), { port: 444, https: true });
assert.deepEqual(webOf({ Image: 'gitea/gitea', Ports: [{ PrivatePort: 3001, PublicPort: 3001, Type: 'tcp' }, { PrivatePort: 3000, PublicPort: 3000, Type: 'tcp' }] }, lan), { port: 3000, https: false });
assert.deepEqual(webOf({ Ports: [{ PrivatePort: 9443, PublicPort: 9443, Type: 'tcp' }] }, lan), { port: 9443, https: true });
assert.deepEqual(webOf({ Ports: [{ PrivatePort: 80, Type: 'tcp' }], NetworkSettings: { Networks: { lan: { IPAddress: '10.10.0.3' } } } }, lan), { ip: '10.10.0.3', port: 80, https: false });
assert.equal(webOf({ Ports: [], NetworkSettings: { Networks: { bridge: { IPAddress: '172.17.0.2' } } } }, lan), undefined);
// published on one address: opened there; published on the loopback only: no page
assert.deepEqual(webOf({ Ports: [{ IP: '10.10.0.5', PrivatePort: 3000, PublicPort: 3000, Type: 'tcp' }] }, lan, '10.10.0.2'), { addr: '10.10.0.5', port: 3000, https: false });
assert.equal(webOf({ Ports: [{ IP: '127.0.0.1', PrivatePort: 3000, PublicPort: 3000, Type: 'tcp' }] }, lan), undefined);
// several unpublished ports: listed for pickPort, SSH and DNS left out; on the host's network, at the server
assert.deepEqual(webOf({ Ports: [{ PrivatePort: 22, Type: 'tcp' }, { PrivatePort: 3000, Type: 'tcp' }, { PrivatePort: 80, Type: 'tcp' }], NetworkSettings: { Networks: { lan: { IPAddress: '10.10.0.3' } } } }, lan), { ip: '10.10.0.3', port: 80, https: false, alt: [80, 3000] });
assert.deepEqual(webOf({ HostConfig: { NetworkMode: 'host' }, Ports: [{ PrivatePort: 3000, Type: 'tcp' }] }, lan, '10.10.0.2'), { addr: '10.10.0.2', port: 3000, https: false });
assert.equal(webOf({ HostConfig: { NetworkMode: 'host' }, Ports: [] }, lan), undefined);
// Homeport on its own home-network address: published ports open at the server's address
assert.deepEqual(webOf({ Ports: [{ PrivatePort: 3000, PublicPort: 3000, Type: 'tcp' }] }, lan, '10.10.0.2'), { addr: '10.10.0.2', port: 3000, https: false });
assert.ok(sameNet('10.10.0.2', '10.10.0.4', 24) && !sameNet('172.17.0.1', '10.10.0.4', 24) && sameNet('10.10.3.9', '10.10.0.4', 16) && !sameNet('10.10.1.2', '10.10.0.4', 24));
const cf = 'services:\n  a:\n    devices:\n      - /dev/dri:/dev/dri\n      - /dev/vcsm:/dev/vcsm\n    ports:\n      - target: 80\n        published: "8097"\n      - "9000:9000"\n';
const noDev = fixCompose(cf, 'Error response from daemon: error gathering device information while adding custom device "/dev/vcsm": no such file or directory', new Set());
assert(!noDev.text.includes('vcsm') && noDev.text.includes('/dev/dri'));
const mv = fixCompose(cf, 'Error response from daemon: failed to set up container networking: Bind for 0.0.0.0:8097 failed: port is already allocated', new Set([8098]));
assert.deepEqual(mv.moved, { 8097: 8099 }); assert(mv.text.includes('published: "8099"'));
const mv2 = fixCompose(cf, 'listen tcp4 0.0.0.0:9000: bind: address already in use', new Set());
assert(mv2.text.includes('- "9001:9000"'));
assert.equal(fixCompose(cf, 'something else', new Set()), null);
const lone = fixCompose('services:\n  a:\n    devices:\n      - /dev/vcsm:/dev/vcsm\n    image: x\n', 'custom device "/dev/vcsm": no such file', new Set());
assert.equal(lone.text, 'services:\n  a:\n    image: x\n');
assert.match(plain(new Error('pull access denied for x, repository does not exist')).message, /^The app could not be downloaded/);
const tarred = Buffer.concat([...tarEntry('homeport-backup.json', Buffer.from('{"a":1}')), ...tarEntry('data/0.tar', Buffer.alloc(700, 7)), Buffer.alloc(1024)]);
const back = untar(tarred);
assert.equal(back['homeport-backup.json'].toString(), '{"a":1}');
assert.equal(back['data/0.tar'].length, 700);

// language files: every value keeps its key's {placeholders}; count keys (TN's plural English) give the language's number of forms
const fs = require('node:fs');
const page = fs.readFileSync(__dirname + '/public/index.html', 'utf8');
const counted = [...page.matchAll(/\bTN\([^,]+,\s*'(?:[^'\\]|\\.)*',\s*'((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\'/g, "'"));
const FORMS = { de: 2, es: 2, fr: 2, it: 2, ja: 1, zh: 1, 'zh-Hant': 1, tr: 1, pl: 3, ru: 3 };
const holes = s => [...s.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join();
for (const code of Object.keys(FORMS)) {
  const words = JSON.parse(fs.readFileSync(`${__dirname}/public/lang/${code}.json`, 'utf8'));
  assert(words._language, code);
  for (const [k, v] of Object.entries(words)) {
    if (k === '_language') continue;
    const forms = v.split('|');
    assert.equal(forms.length, counted.includes(k) ? FORMS[code] : 1, `${code}: ${k}`);
    for (const f of forms) assert.equal(holes(f), holes(k), `${code}: ${k}`);
  }
}
console.log('ok');

// The server's own addresses from /proc/net/fib_trie: LOCAL /32 entries, loopback left out.
assert.deepEqual(localAddrs(`Main:
  +-- 0.0.0.0/0 3 0 5
     |-- 0.0.0.0
        /0 universe UNICAST
     +-- 10.10.0.0/24 2 0 2
        |-- 10.10.0.0
           /24 link UNICAST
        |-- 10.10.0.253
           /32 host LOCAL
        |-- 10.10.0.255
           /32 link BROADCAST
     |-- 127.0.0.1
        /32 host LOCAL
Local:
  +-- 10.0.5.0/24 2 0 2
     |-- 10.0.5.1
        /32 host LOCAL
`), ['10.10.0.253', '10.0.5.1']);

// the update schedule: a day time on the 24-hour clock, and one of three choices
assert.ok(validSched({ check: true, time: '04:00', auto: 'chosen' }));
assert.ok(validSched({ check: false, time: '23:59', auto: 'all' }));
assert.ok(!validSched({ check: true, time: '24:00', auto: 'none' }));
assert.ok(!validSched({ check: true, time: '4:00', auto: 'none' }));
assert.ok(!validSched({ check: 'yes', time: '04:00', auto: 'none' }));
// tiles at Homeport's own address move to the server's, except Homeport itself; other addresses stay
{
  const apps = [{ name: 'a', url: 'http://10.10.0.4:3002' }, { name: 'b', url: 'http://10.10.0.4:80/x' }, { name: 'h', url: 'http://10.10.0.4:3000' },
    { name: 'c', url: 'http://10.10.0.40:8080' }, { name: 'd', url: 'http://10.10.0.4' }];
  assert.deepEqual(movedTiles(apps, '10.10.0.4', '10.10.0.253', 3000).map(a => a.url),
    ['http://10.10.0.253:3002', 'http://10.10.0.253:80/x', 'http://10.10.0.4:3000', 'http://10.10.0.40:8080', 'http://10.10.0.253']);
}
assert.ok(!validSched({ check: true, time: '04:00', auto: 'some' }));
// a tile on the server's address is up when a running, healthy container publishes its port
{
  const way = { host: '10.10.0.253', addrs: ['10.10.0.253', '172.17.0.1'] };
  const list = [{ state: 'running', status: 'Up 2 hours', ports: [3002] }, { state: 'running', status: 'Up 1 minute (health: starting)', ports: [8005] }, { state: 'exited', status: 'Exited (0)', ports: [8081] }];
  assert.ok(byContainer('http://10.10.0.253:3002', way, list));
  assert.ok(!byContainer('http://10.10.0.253:8005', way, list) && !byContainer('http://10.10.0.253:8081', way, list));
  assert.ok(!byContainer('http://10.10.0.9:3002', way, list) && !byContainer('nonsense', way, list));
}

// a store app's tile goes where its container really is
{
  const kp = { service: 'app', inside: { 3003: 3000, 3004: 3001 }, web: { port: 3004, https: true } };
  assert.equal(realWeb('3003', [kp], 'app'), kp.web);
  const st = { service: 'app', inside: { 8088: 80 }, web: { port: 8088, https: false } }, db = { service: 'db', inside: { 5432: 5432 }, web: { port: 5432, https: false } };
  assert.equal(realWeb('80', [db, st], 'app'), st.web); // the store's port isn't published: the main service's
  const npm = { service: 'app', inside: { 80: 80, 81: 81, 443: 443 }, web: { port: 443, https: true } };
  assert.equal(realWeb('81', [npm], 'app'), null); // its page is on 81, as the store says
  assert.equal(realWeb('8123', [{ service: 'app', inside: {}, web: { port: 8123 } }], 'app'), null); // host network: nothing published
}
// installed again: the same tile, moved; its exact copy goes, other servers' tiles and other addresses stay
{
  const a = { name: 'K', url: 'http://10.10.0.253:3003', icon: 'mine' }, far = { name: 'K', url: 'http://192.168.1.10:3003' }, app = { name: 'K', url: 'https://10.10.0.253:3004', icon: 'store' };
  assert.deepEqual(placeTile([far, a, { ...a }], app, ['10.10.0.253']), [far, { ...a, url: app.url }]);
  assert.deepEqual(placeTile([far], app, ['10.10.0.253']), [far, app]);
}
// a recreated container keeps the volumes Docker named itself: the image's own, and compose's "- /extra"
{
  const vol = (Name, Destination, RW = true) => ({ Type: 'volume', Name, Destination, RW });
  const c = { HostConfig: { Binds: ['/srv/a:/config', 'named:/named/:rw'], Mounts: [{ Type: 'volume', Target: '/extra' }, { Type: 'volume', Source: 'kept', Target: '/kept' }, { Type: 'tmpfs', Target: '/tmp' }], Memory: 5 },
    Mounts: [{ Type: 'bind', Source: '/srv/a', Destination: '/config', RW: true }, vol('named', '/named'), vol('aaa', '/extra'), vol('kept', '/kept'), vol('bbb', '/data'), vol('ccc', '/ro', false)] };
  assert.deepEqual(hostOf(c), { Binds: ['/srv/a:/config', 'named:/named/:rw', 'aaa:/extra', 'bbb:/data', 'ccc:/ro:ro'], Mounts: [{ Type: 'volume', Source: 'kept', Target: '/kept' }, { Type: 'tmpfs', Target: '/tmp' }], Memory: 5 });
  assert.deepEqual(hostOf({ HostConfig: { Binds: null }, Mounts: [] }).Binds, []);
  assert.deepEqual(hostOf({ HostConfig: { Binds: ['/lone'] }, Mounts: [vol(undefined, '/lone')] }).Binds, ['/lone']); // Docker takes a bare path too, and doesn't name it
}
// the stores' /DATA: kept as it is, unless the server's system runs from memory (QNAP), then on Docker's disk
{
  const mounts = (...host) => ['700 600 0:90 / / rw - overlay overlay rw', ...host, '720 700 253:0 /Container/container-station-data/lib/docker/containers/abc/hostname /etc/hostname rw,relatime - ext4 /dev/mapper/cachedev1 rw'].join('\n');
  const ram = '710 700 0:2 / /homeport-host ro,relatime master:1 - tmpfs none rw,size=409600k', disk = '711 710 253:0 / /homeport-host/share/CACHEDEV1_DATA rw,relatime master:9 - ext4 /dev/mapper/cachedev1 rw';
  assert.equal(dataRoot(mounts(ram, disk)), '/share/CACHEDEV1_DATA/Container/DATA');
  assert.equal(dataRoot(mounts('710 700 253:0 / /homeport-host ro - ext4 /dev/sda1 rw')), '/DATA');
  assert.equal(dataRoot(mounts(ram, disk, '712 710 8:1 / /homeport-host/DATA rw - ext4 /dev/sdb1 rw')), '/DATA'); // a disk mounted there
  assert.equal(dataRoot(mounts(ram, disk).replace('/Container/container-station-data/lib/docker', '')), null); // Docker's disk image, as on Unraid
  assert.equal(dataRoot('22 1 0:2 / / rw - tmpfs none rw'), '/DATA'); // Homeport not in a container: as before
  const yml = 'services:\n  a:\n    volumes:\n      - type: bind\n        source: /DATA/AppData/$AppID/db\n        target: /DATA\n      - /DATA/Media:/DATA/Media:ro\n      - "/DATA:/files"\n      - source: "/DATA/x y"\n      - /DATABASE:/d\n      - named:/DATA\n    command:\n      - /DATA/run\nx-casaos:\n  volumes:\n    - container: /DATA\n';
  assert.equal(moveData(yml, '/s/$1'), 'services:\n  a:\n    volumes:\n      - type: bind\n        source: /s/$1/AppData/$AppID/db\n        target: /DATA\n      - /s/$1/Media:/DATA/Media:ro\n      - "/s/$1:/files"\n      - source: "/s/$1/x y"\n      - /DATABASE:/d\n      - named:/DATA\n    command:\n      - /DATA/run\nx-casaos:\n  volumes:\n    - container: /DATA\n');
}
// other folders that would be in that memory: a volume in place of each, the same one wherever the folder is used
(async () => {
  const b = (source, target, more) => ({ type: 'bind', source, target, bind: { create_host_path: true }, ...more }), asked = [];
  const r = await toVolumes({ services: {
    a: { volumes: [b('/var/lib/casaos', '/var/lib/casaos'), b('/var/run/docker.sock', '/var/run/docker.sock'), { type: 'volume', source: 'db', target: '/db' }, b('/d/stacks/x/conf', '/conf', { read_only: true })] },
    b: { volumes: [b('/var/lib/casaos', '/other'), b('/conf', '/c')] }, c: {} } }, '/d/stacks/x', async (at, key) => { asked.push(key); return !at.endsWith('.sock'); });
  assert.deepEqual(r.keys, ['folder-var-lib-casaos', 'folder-conf', 'folder-conf-2']);
  assert.deepEqual(r.services.a, [{ type: 'volume', source: 'folder-var-lib-casaos', target: '/var/lib/casaos', read_only: false }, b('/var/run/docker.sock', '/var/run/docker.sock'), { type: 'volume', source: 'db', target: '/db' }, { type: 'volume', source: 'folder-conf', target: '/conf', read_only: true }]);
  assert.deepEqual(r.services.b.map(v => v.source + v.target), ['folder-var-lib-casaos/other', 'folder-conf-2/c']);
  assert.equal(asked.length, 4); assert.ok(!r.services.c);
})().catch(e => { console.error(e); process.exit(1); });

// another server's address, and which requests are passed on to it
assert.equal(serverUrl('10.10.0.2:3000'), 'http://10.10.0.2:3000');
assert.equal(serverUrl(' https://home.example/port/ '), 'https://home.example/port');
for (const bad of ['', 'ftp://a', 'http://u:p@a', 'file:///etc', null]) assert.equal(serverUrl(bad), null);
assert.equal('/api/on/0123abcd/api/history?id=1'.match(FORWARD)[2], '/api/history?id=1');
for (const no of ['servers', 'config', 'status', 'wallpaper', 'on/0123abcd/api/stats', '../api/servers', 'statsx']) assert.ok(!FORWARD.test('/api/on/0123abcd/api/' + no), no);

// moving an app: the database starts first, a used folder is told from an empty one, tiles follow, big shared folders aren't ticked
{
  const c = (service, deps, NetworkMode = 'x') => ({ name: service, service, deps, host: { NetworkMode } });
  assert.deepEqual(inOrder([c('web', ['db', 'cache']), c('side', [], 'container:web'), c('cache', ['db']), c('db', [])]).map(x => x.name), ['db', 'cache', 'web', 'side']);
  assert.equal(inOrder([c('a', ['b']), c('b', ['a'])]).length, 2); // a loop ends
  const end = Buffer.alloc(1024), dir = tarEntry('data/', Buffer.alloc(0)), file = tarEntry('data/x', Buffer.from('hello'));
  assert.equal(tarNames(Buffer.concat([...dir, end]), 2), 1);
  assert.equal(tarNames(Buffer.concat([...dir, ...file, end]), 2), 2);
  assert.equal(tarNames(Buffer.concat(dir), 2), null); // cut short: not known yet
  const pax = tarEntry('PaxHeader', Buffer.from('30 mtime=1.5\n')); pax[0][156] = 'x'.charCodeAt(0);
  assert.equal(tarNames(Buffer.concat([...pax, ...dir, end]), 2), 1);
  const apps = ['http://10.0.0.1:8080', 'https://10.0.0.1:8443/ui/', 'http://10.0.0.1:9000', 'http://10.0.0.9:8080'].map(url => ({ name: 'x', url }));
  assert.deepEqual(retarget(apps, ['10.0.0.1'], [8080, 8443], '10.0.0.2', { 8080: 8081 }).map(a => a.url), ['http://10.0.0.2:8081', 'https://10.0.0.2:8443/ui/', 'http://10.0.0.1:9000', 'http://10.0.0.9:8080']);
  assert.ok(ownFolder('/share/CE/Container/DATA/AppData/x/config', ['x'], '/share/CE/Container/DATA') && ownFolder('/srv/jellyfin/config', ['jellyfin'], '/DATA') && !ownFolder('/share/Films', ['jellyfin'], '/DATA'));
}

// backups: which names are taken for files, when one is due, and a file read back however its bytes arrive
assert.ok(APPKEY.test('s-paperless') && APPKEY.test('c-net.labs_home') && BFILE.test('2026-12-25_03-00-07.tar.gz'));
for (const no of ['..', 's-..', 's-a/b', 'x-a', 's-', 's-a\\b', 's-a\n']) assert.ok(!APPKEY.test(no), no);
for (const no of ['.part', '../x.tar.gz', '2026-12-25_03-00-07.tar.gz/..']) assert.ok(!BFILE.test(no), no);
assert.ok(due('03:00', new Date(2026, 0, 1, 3, 9)) && !due('03:00', new Date(2026, 0, 1, 3, 10)) && !due('03:00', new Date(2026, 0, 1, 2, 59)));
assert.deepEqual(['volume:db-restored-3', 'bind:/srv/x-moved-2/a.conf', 'bind:/srv/restored-1'].map(firstName), ['volume:db', 'bind:/srv/x/a.conf', 'bind:/srv/restored-1']);
assert.ok(validPlan({ on: true, time: '03:00', keep: 7, copy: [], skip: [] }) && !validPlan({ on: true, time: '03:00', keep: 0, copy: [], skip: [] }) && !validPlan(null));
{
  const pax = tarEntry('PaxHeader', Buffer.from('20 path=default.conf\n')); pax[0][156] = 'x'.charCodeAt(0);
  const got = tarRename(Buffer.concat([...pax, ...tarEntry('default.conf', Buffer.from('hi')), Buffer.alloc(1024)]), 'site.conf');
  assert.deepEqual(Object.entries(untar(got)).map(([k, v]) => [k, String(v)]), [['site.conf', 'hi']]);
  assert.ok(got.subarray(0, 512).equals(tarEntry('site.conf', Buffer.from('hi'))[0]) || got.toString('latin1', 148, 154) === tarEntry('site.conf', Buffer.from('hi'))[0].toString('latin1', 148, 154));
}
// a copy that lacks a file, or stops early, is told from a whole one
(async () => {
  const { tally, tarBody, inRoots, hostFolder, toWarn, same, fits } = require('./server.js');
  const entry = (name, body, type) => { const [h, ...rest] = tarEntry(name, Buffer.from(body || '')); if (type) { h[156] = type.charCodeAt(0); h.fill(32, 148, 156); h.write(h.reduce((a, b) => a + b, 0).toString(8).padStart(6, '0') + '\0 ', 148); } return [h, ...rest]; };
  const long = 'a'.repeat(150), pax = `${`path=2/${long}`.length + 5} path=2/${long}\n`, end = Buffer.alloc(1024);
  const read = async (tar, step) => { const t = [tally(), tally(), tally()]; const out = []; for await (const c of tarBody((function* () { for (let i = 0; i < tar.length; i += step) yield tar.subarray(i, i + step); })(), inRoots(t))) out.push(c); return { t, out: Buffer.concat(out) }; };
  const body = Buffer.concat([...entry('0/', '', '5'), ...entry('0/x', 'hello'), ...entry('0/sub/', '', '5'), ...entry('1/x', 'h'.repeat(1000)), ...entry('PaxHeader', pax, 'x'), ...entry('2/short', 'hi'), ...entry('9/none', 'x')]);
  const whole = Buffer.concat([body, end]), was = await read(whole, 1e6);
  assert.deepEqual(was.t.map(t => [t.files, t.bytes]), [[2, 5], [1, 1000], [1, 2]]);
  assert.ok(was.out.equals(body)); // without its end, so that another can follow
  for (const step of [1, 511, 513]) assert.deepEqual((await read(whole, step)).t, was.t);
  for (const cut of [body, body.subarray(0, body.length - 512), body.subarray(0, 700), Buffer.alloc(0)]) await assert.rejects(read(cut, 1000), /before its end/);
  const bad = Buffer.from(whole); bad[512] ^= 1; await assert.rejects(read(bad, 1000), /damaged/);
  const less = await read(Buffer.concat([...entry('0/', '', '5'), ...entry('0/x', 'hellO'), ...entry('0/subs/', '', '5'), end]), 1000);
  assert.ok(!same(less.t[0], was.t[0]) && same(was.t[0], was.t[0], true) && !same({ gone: true }, was.t[0]));
  const lsio = { build_version: 'Linuxserver.io version:- v2.8.9-ls379' };
  assert.deepEqual(toWarn(['/app/www', '/app/www/lang', '/data', '/defaults'], lsio), ['/data']);
  assert.deepEqual(toWarn(['/app/www', '/app/www/lang', '/application'], {}), ['/app/www', '/application']);
  assert.equal(hostFolder({ Driver: 'local', Options: { type: 'none', o: 'rw,bind', device: '/srv/x' } }), '/srv/x');
  for (const Options of [null, { type: 'nfs', o: 'addr=10.0.0.9,rw', device: ':/x' }, { type: 'cifs', device: '//nas/x' }]) assert.equal(hostFolder({ Driver: 'local', Options }), null);
  const g = 1024 ** 3; fits([{ dev: 1, free: 3 * g, bytes: g }, { dev: 2, free: 3 * g, bytes: 2 * g }]);
  assert.throws(() => fits([{ dev: 1, free: 3 * g, bytes: 2 * g }, { dev: 1, free: 3 * g, bytes: g }]), /free space/); // together on one disk
})().catch(e => { console.error(e); process.exit(1); });
(async () => {
  const fs = require('node:fs'), zlib = require('node:zlib'), file = require('node:path').join(fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'hp-')), 'b');
  const meta = { homeport: 2, spec: { containers: [{ name: 'x' }], mounts: [] }, copy: [], dirs: [], pad: 'é'.repeat(90000) }, data = require('node:crypto').randomBytes(300000);
  const whole = Buffer.concat([...tarEntry('homeport-backup.json', Buffer.from(JSON.stringify(meta))), data]);
  const read = async () => { const b = await openBackup(file), out = []; for await (const c of b.rest()) out.push(c); return { meta: b.meta, data: Buffer.concat(out) }; };
  for (const bytes of [whole, zlib.gzipSync(whole)]) {
    fs.writeFileSync(file, bytes);
    const got = await read();
    assert.deepEqual(got.meta, meta); assert.ok(got.data.equals(data));
  }
  for (const bad of [Buffer.from('no'), Buffer.alloc(2000), whole.subarray(0, 3000), zlib.gzipSync(whole).subarray(0, 400), Buffer.concat(tarEntry('other.json', Buffer.from('{}')))]) { fs.writeFileSync(file, bad); await assert.rejects(openBackup(file), /not a Homeport backup/); }
  fs.writeFileSync(file, zlib.gzipSync(whole).subarray(0, 200000)); // cut short in the files: must not pass for whole
  await assert.rejects(read());
  fs.rmSync(require('node:path').dirname(file), { recursive: true });
})().catch(e => { console.error(e); process.exit(1); });
{
  const { appSites, foundTiles, letter, watch, certRequest } = require('./server.js');
  const app = (id, name, port, o = {}) => ({ id, name, image: `x/${name}:1`, state: 'running', web: { port }, inside: { [port]: port }, ...o });
  const list = [app('1', 'vaultwarden', 3002), app('2', 'paper-web-1', 8000, { stack: 'paper', service: 'web' }), app('3', 'paper-db-1', 5432, { stack: 'paper', service: 'db' }), app('4', 'homeport', 80), app('5', 'me', 3000, { self: true }), app('6', 'off', 81, { state: 'exited' })];
  assert.deepEqual(foundTiles(list, '10.0.0.2').map(t => [t.name, t.url]), [['Homeport', 'http://10.0.0.2:80'], ['Paper', 'http://10.0.0.2:8000'], ['Vaultwarden', 'http://10.0.0.2:3002']]);
  // an app has its tile when one leads to any of its ports there, or has its name; the same port elsewhere is another app
  const two = [{ id: 'a', name: 'keepass', image: 'x', state: 'running', ports: [3003, 3004], inside: { 3003: 3000, 3004: 3001 }, web: { addr: '10.0.0.2', port: 3004, https: true } }], offered = (name, url) => foundTiles(two, 'x', [{ name, url }]).length;
  assert.deepEqual([offered('K', 'http://10.0.0.2:3003'), offered('K', 'https://10.0.0.2:3004/'), offered('Keepass', 'https://k.example.com'), offered('K', 'http://10.0.0.9:3003'), offered('K', 'http://10.0.0.2:81')], [0, 0, 0, 1, 1]);
  const s = { id: 'a', name: 'Living Room', url: 'http://10.0.0.9:3000' }, at = appSites(list, [{ s, list: [app('7', 'vaultwarden', 90), app('1', 'twin', 91), app('8', 'gitea', 92, { web: { port: 92, ip: '10.0.0.50' } })] }], { gw: '172.18.0.1' });
  assert.deepEqual([...at].map(([n, t]) => `${n} ${t.host}:${t.port}`), ['homeport-2 172.18.0.1:80', 'paper 172.18.0.1:8000', 'vaultwarden 172.18.0.1:3002', 'gitea 10.0.0.50:92', 'vaultwarden-living-room 10.0.0.9:90']);
  assert.deepEqual([...appSites(list, [{ s, list: [app('9', 'off', 90)] }], {}).keys()].at(-1), 'off-living-room'); // stopped here: its name isn't given to another server's
  assert.equal(JSON.parse(letter('https://api.telegram.org/bot1/sendMessage?chat_id=5', 'a', 'b').body).chat_id, '5');
  assert.equal(letter('https://ntfy.sh/x', 'ă', 'b').url, 'https://ntfy.sh/x?title=%C4%83');
  const say = (oks) => { const k = 'w' + oks; return [...oks].map((o, i) => watch(k, o === '1', 1e6 + i * 60e3)).map((x, i) => x && `${x}@${i}`).filter(Boolean).join(); };
  assert.equal(say('1110111'), ''); // a restart is no news
  assert.equal(say('100000111'), 'bad@3,ok@8');
  assert.equal(say('1010101010'), 'bad@3'); // falls and starts again and again: said once
  const key = require('node:crypto').generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey, req = certRequest(key, '*.home.example.com');
  assert.ok(req[0] === 0x30 && req.length === (req[1] === 0x82 ? 4 + req.readUInt16BE(2) : req[1] === 0x81 ? 3 + req[2] : 2 + req[1])); // read by a real server in the tests on the VM
}
(async () => { // the helper on the server's network: only who has the key comes through, only to this server, and it ends with Homeport
  const net = require('node:net'), app = net.createServer(k => k.on('error', () => {}).on('data', b => k.end('app:' + b))).listen(0, '127.0.0.1');
  await new Promise(ok => app.once('listening', ok));
  const p = require('node:child_process').spawn(process.execPath, ['-e', `(${require('./server.js').doorman})()`], { env: { ...process.env, KEY: 'k1', AT: '127.0.0.1' } }), gone = new Promise(ok => p.once('exit', ok));
  const port = +await new Promise(ok => p.stdout.once('data', ok)), to = app.address().port;
  const say = (...parts) => new Promise(ok => { let got = ''; const k = net.connect(port, '127.0.0.1', async () => { for (const x of parts) { k.write(x); await new Promise(r => setTimeout(r, 50)); } }); k.on('data', b => got += b).on('error', () => {}).on('close', () => ok(got)); });
  assert.deepEqual(await Promise.all([say(`k1 127.0.0.1 ${to}\nhi`), say('k1 127.0.', `0.1 ${to}\n`, 'hi'), say(`no 127.0.0.1 ${to}\nhi`), say(`k1 192.0.2.1 ${to}\nhi`), say(`k1 127.0.0.1 x\nhi`), say('x'.repeat(300))]), ['app:hi', 'app:hi', '', '', '', '']);
  const hold = net.connect(port, '127.0.0.1', () => hold.write('k1\n'));
  assert.equal(String(await new Promise(ok => hold.once('data', ok))), 'ok');
  hold.destroy(); await gone; app.close();
})().catch(e => { console.error(e); process.exit(1); });
{ // what an AI app is told of an app's options, and secrets made for it
  const { masked, fillRandom, newEnv } = require('./server.js');
  assert.deepEqual(['DB_PASSWORD=a=b', 'APP_KEY=x', 'TZ=Europe/Paris', 'EMPTY_TOKEN=', 'DB=mysql://u:p4/s@s@db/x', 'CONN=Server=db;Password=x', 'NOTHING'].map(masked), [['DB_PASSWORD', '(hidden)'], ['APP_KEY', '(hidden)'], ['TZ', 'Europe/Paris'], ['EMPTY_TOKEN', ''], ['DB', 'mysql://u:(hidden)@db/x'], ['CONN', '(hidden)'], ['NOTHING', '']]);
  assert.match(fillRandom('base64:{random}'), /^base64:[\w+/]{43}=$/); assert.notEqual(fillRandom('{random}'), fillRandom('{random}')); assert.equal(fillRandom('$& {x}'), '$& {x}');
  assert.deepEqual(newEnv(['A=1', 'B=x=y', 'C=3'], { B: '2', D: '4' }, ['C']), ['A=1', 'B=2', 'D=4']);
  assert.throws(() => newEnv(['APP_KEY=base64:abc='], { APP_KEY: 'base64:{random}' }, []), /already has a value/);
  assert.match(newEnv(['APP_KEY='], { APP_KEY: 'base64:{random}' }, [])[0], /^APP_KEY=base64:.{44}$/);
}
{ // the desktop app's list of servers, encrypted on the disk
  const { seal, unseal } = require('./server.js'), key = require('node:crypto').randomBytes(32), kept = seal('[{"password":"ă b"}]', key);
  assert.equal(unseal(kept, key), '[{"password":"ă b"}]'); assert(!kept.includes('password'));
  assert.throws(() => unseal(kept, Buffer.alloc(32)));
  const b = Buffer.from(kept, 'base64'); b[30] ^= 1; assert.throws(() => unseal(b.toString('base64'), key)); // changed on the disk
}
{ // a store app's own folders and secrets
  const { userIds, storeKeys, likeKey, putKeys } = require('./server.js');
  const passwd = 'root:x:0:0::/:/bin/sh\nnode:x:1000:1001::/home/node:/bin/sh\n', group = 'root:x:0:\nstaff:x:50:\n';
  assert.deepEqual(['1000:1000', '1000', '5000', 'node', 'node:staff', 'nobody', ''].map(u => userIds(u, passwd, group)), ['1000:1000', '1000:1001', '5000:0', '1000:1001', '1000:50', null, null]);
  const text = "services:\n  a:\n    environment:\n      APP_KEY: SomeRandomStringOf32CharsExactly\n      OTHER: 'wget http://b/cron/SomeRandomStringOf32CharsExactly'\n      RESEND_API_KEY: your-resend-api-key\n      DB_PASSWORD: averyverylongpassword\n      SHORT_SECRET: abc123\n      BLANK_SECRET: ${SOMETHING_LONG_HERE}\n  b:\n    environment:\n      - N8N_ENCRYPTION_KEY=super-secret-key\n      - NAME=my-super-secret-key\nx-casaos:\n  tip: SomeRandomStringOf32CharsExactly\n";
  const pairs = storeKeys(text);
  assert.deepEqual(pairs, [['APP_KEY', 'SomeRandomStringOf32CharsExactly'], ['N8N_ENCRYPTION_KEY', 'super-secret-key']]);
  const put = putKeys(text, pairs, { APP_KEY: 'NEW$&1', N8N_ENCRYPTION_KEY: 'NEW2' });
  assert.equal(put, text.replace('APP_KEY: SomeRandomStringOf32CharsExactly', () => 'APP_KEY: NEW$&1').replace("cron/SomeRandomStringOf32CharsExactly'", () => "cron/NEW$&1'").replace('KEY=super-secret-key', 'KEY=NEW2'));
  assert.equal(putKeys(text, pairs, {}), text);
  assert.match(likeKey('SomeRandomStringOf32CharsExactly'), /^[a-z][A-Za-z0-9]{31}$/); assert.notEqual(likeKey('super-secret-key'), likeKey('super-secret-key'));
  assert.match(likeKey('0123456789abcdef0123456789abcdef'), /^[abcdf][0-9a-f]{31}$/);
  const b64 = likeKey('GeRUoEkw3zbzaWSp/sWpq+joeNPGa6Sg2oi2le+OKCc='); assert.equal(Buffer.from(b64, 'base64').toString('base64'), b64);
}

// The path of an app's file comes from the page: whole, and going nowhere but down.
for (const p of ['/config', '/config/a b/ț.json', '/a/..b']) assert.equal(filePath(p), p);
for (const p of ['', 'config', '/', '/config/', '/config/../etc', '/config//a', '/config/./a', '/a\0b', undefined, ['/a']]) assert.throws(() => filePath(p), /Invalid path/);

// The one file in a tar, whatever comes before it and however it arrives.
(async () => {
  const body = Buffer.from('x'.repeat(700) + 'end'), long = tarEntry('longlink', Buffer.from('a'.repeat(150) + '\0'));
  long[0][156] = 'L'.charCodeAt(0);
  const whole = Buffer.concat([...long, ...tarEntry('f', body), Buffer.alloc(1024)]);
  for (const step of [1, 511, 512, 700, 1e5]) {
    const got = [];
    for await (const c of fileIn((function* () { for (let i = 0; i < whole.length; i += step) yield whole.subarray(i, i + step); })())) got.push(c);
    assert(Buffer.concat(got).equals(body), `fileIn, ${step} at a time`);
  }
  await assert.rejects(async () => { for await (const _ of fileIn([whole.subarray(0, 1800)])); }, /stopped/);
  for await (const _ of fileIn([Buffer.concat([...tarEntry('empty', Buffer.alloc(0)), Buffer.alloc(1024)])])) assert.fail('an empty file has no bytes');
})();

// Two-step sign-in: the codes of RFC 6238 (its last six digits), each good once, a phone's clock half a minute off.
{
  const { totp, codeStep, base32, limits, limitsOf, listDevices, registryOf, LOOKS, OPEN } = require('./server.js');
  const key = Buffer.from('12345678901234567890').toString('hex');
  for (const [t, code] of [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [2000000000, '279037'], [20000000000, '353130']]) assert.equal(totp(key, Math.floor(t / 30)), code);
  assert.deepEqual([-2, -1, 0, 1, 2].map(d => codeStep(key, totp(key, 1000 + d), 0, 1000)), [undefined, 999, 1000, 1001, undefined]);
  assert.equal(codeStep(key, totp(key, 1000), 1000, 1000), undefined);
  assert.equal(base32(key), 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');

  // what stays open on a locked page, and what a password for looking may see
  for (const u of ['/', '/index.html', '/lang/de.json', '/api/sign-in', '/api/backups', '/api/backups/x']) assert(OPEN.test(u), u);
  for (const u of ['/api/config', '/api/containers', '/api/sign-in/two', '/api/backupsx', '/mcpx', '/api/on/12345678/api/stats']) assert(!OPEN.test(u), u);
  for (const u of ['/api/containers', '/api/stats', '/api/updates?image=x']) assert(LOOKS.test(u), u);
  for (const u of ['/api/containers/a/logs', '/api/containers/a/settings', '/api/stacks/x', '/api/events', '/api/registries', '/api/space', '/api/devices', '/api/backups']) assert(!LOOKS.test(u), u);

  // limits: only what is different changes, by whatever means it was set before
  const h = { NanoCpus: 0, CpuQuota: 150000, CpuPeriod: 100000, Memory: 512 * 2 ** 20, Devices: [{ PathOnHost: '/dev/dri', PathInContainer: '/dev/dri', CgroupPermissions: 'rwm' }], DeviceRequests: null };
  assert.deepEqual(limitsOf(h), { cpus: 1.5, memory: 512, devices: ['/dev/dri:/dev/dri'], gpu: false });
  assert.deepEqual(limits(limitsOf(h), h), {}); assert.deepEqual(limits({}, h), {});
  assert.deepEqual(limits({ cpus: 0.5 }, h), { NanoCpus: 5e8, CpuQuota: 0, CpuPeriod: 0 });
  assert.deepEqual(limits({ memory: 0, devices: ['/dev/ttyUSB0'] }, h), { Memory: 0, MemorySwap: 0, Devices: [{ PathOnHost: '/dev/ttyUSB0', PathInContainer: '/dev/ttyUSB0', CgroupPermissions: 'rwm' }] });
  assert.equal(limits({ gpu: true }, h).DeviceRequests.length, 1); assert.deepEqual(limits({ gpu: false }, { DeviceRequests: limits({ gpu: true }).DeviceRequests }).DeviceRequests, []);
  for (const b of [{ cpus: -1 }, { cpus: '1' }, { cpus: NaN }, { memory: 5 }, { memory: 64.5 }, { devices: ['/etc/passwd:/x'] }, { devices: 'x' }]) assert.throws(() => limits(b, h), /Invalid/);

  const hub = 'https://index.docker.io/v1/';
  assert.deepEqual(['nginx', 'nginx:1.2', 'me/app', 'docker.io/me/app', 'ghcr.io/me/app', 'localhost/app', 'nas:5000/app:1'].map(registryOf), [hub, hub, hub, hub, 'ghcr.io', 'localhost', 'nas:5000']);
  assert.deepEqual(listDevices('/no-such-folder'), { list: [], nvidia: false });
}

// The page: the changes of a file, line by line.
{
  const page = fs.readFileSync(__dirname + '/public/index.html', 'utf8'), diff = eval(`(${page.match(/^function diff\([^]*?^}/m)[0]})`);
  const of = (a, b) => diff(a, b).map(l => l.join('')).join('|');
  assert.equal(of('a\nb\nc', 'a\nx\nc'), ' a|-b|+x| c'); assert.equal(of('a', 'a'), ' a'); assert.equal(of('a\nb', 'a\nb\nb'), ' a| b|+b');
  for (const [a, b] of [['a\nb\nc\nd', 'b\nd\ne'], ['', 'x\ny'], ['1\n2\n3\n1', '3\n1\n2']]) {
    const d = diff(a, b); assert.equal(d.filter(l => l[0] !== '+').map(l => l[1]).join('\n'), a); assert.equal(d.filter(l => l[0] !== '-').map(l => l[1]).join('\n'), b);
  }
}

// The program that lists and writes an app's files. Its paths are a server's, so not on Windows.
if (process.platform !== 'win32') {
  const os = require('node:os'), base = fs.realpathSync(fs.mkdtempSync(os.tmpdir() + '/hp-files-'));
  const app = base + '/app', media = base + '/media', put = base + '/new';
  fs.mkdirSync(app + '/sub', { recursive: true }); fs.mkdirSync(media); fs.mkdirSync(base + '/app2');
  fs.writeFileSync(app + '/conf', 'one two three', { mode: 0o600 }); fs.writeFileSync(base + '/secret', 'no'); fs.writeFileSync(base + '/app2/x', 'no');
  fs.symlinkSync(base + '/secret', app + '/out'); fs.symlinkSync(base, app + '/up'); fs.symlinkSync(base + '/app2', app + '/twin'); fs.symlinkSync('conf', app + '/in'); fs.symlinkSync(base + '/made', app + '/none');
  const roots = [{ at: '/config', real: app, ro: false }, { at: '/config/media', real: media, ro: true }];
  const list = path => fileWork({ roots, path, max: 100 }), write = (path, text, was) => { fs.writeFileSync(put, text); return fileWork({ roots, path, put, was, size: Buffer.byteLength(text) }); };
  assert.deepEqual(list('').list.map(x => [x.name, x.dir, x.ro]), [['/config', true, false], ['/config/media', true, true]]);
  assert.deepEqual(list('/config').list.filter(x => x.dir || x.file).map(x => x.name), ['conf', 'in', 'sub']);
  assert.equal(fileWork({ roots, path: '/config', max: 2 }).more, true);
  for (const p of ['/config/up', '/config/twin', '/config/up/app2']) assert.equal(list(p).status, 403, p); // out of its folder
  for (const p of ['/etc', '/configs', '/config/nothing']) assert.equal(list(p).status, 404, p);
  assert.equal(write('/config/out', 'x', 'any').status, 403);
  assert.equal(write('/config/up/new', 'x', '').status, 403);
  assert(write('/config/none', 'x', '').error && !fs.existsSync(base + '/made')); // nor made through a link to nowhere
  assert.equal(fs.readFileSync(base + '/secret', 'utf8'), 'no');
  assert.equal(write('/config/media/x', 'x', '').status, 403); // read-only for the app
  // changed in place: the same file, with its permissions; and only the one that was opened
  const was = fs.statSync(app + '/conf');
  assert.equal(write('/config/conf', 'x', '').status, 409);
  assert.equal(write('/config/conf', 'x', String(Math.floor(was.mtimeMs) - 5000)).status, 409);
  const { t } = write('/config/conf', 'four', String(Math.floor(was.mtimeMs))), now = fs.statSync(app + '/conf');
  assert.equal(fs.readFileSync(app + '/conf', 'utf8'), 'four');
  assert.deepEqual([now.ino, now.mode], [was.ino, was.mode]);
  assert(write('/config/in', 'five', String(t)).t && fs.lstatSync(app + '/in').isSymbolicLink() && fs.readFileSync(app + '/conf', 'utf8') === 'five');
  assert(write('/config/sub/new', '', '').t); assert.equal(fs.statSync(app + '/sub/new').uid, fs.statSync(app + '/sub').uid);
  assert.equal(write('/config/sub', 'x', 'any').status, 409);
  assert.equal(fileWork({ roots, path: '/config/big', put, was: '', size: 2 ** 60 }).status, 507);
  assert(!fs.existsSync(app + '/big'));
  fs.rmSync(base, { recursive: true });
}
