const assert = require('node:assert');
const { halfMade, fileWork, fileIn, filePath, toVolumes, firstName, tarRename, validPlan, due, openBackup, APPKEY, BFILE, inOrder, stackPlan, tarNames, retarget, ownFolder, serverUrl, FORWARD, hostOf, dataRoot, moveData, localAddrs, sameNet, movedTiles, byContainer, realWeb, placeTile, pictureType, valid, validSched, installSpec, demux, lanFromRoutes, webOf, fixCompose, plain, tarEntry, untar, behind, heal, overdue, logLines, logStamp } = require('./server.js');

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
{ // a followed log arrives cut anywhere: every way of cutting it gives the same lines
  const all = Buffer.concat([frame(1, '2026-01-01T00:00:01.000000000Z out é\n'), frame(0, ''), frame(2, 'err, no end'), frame(2, ' yet\r\nnext\n'), frame(1, 'open')]);
  const want = ['2026-01-01T00:00:01.000000000Z out é', 'err, no end yet', 'next'];
  for (let n = 1; n <= all.length; n++) {
    const cut = logLines(false), got = [];
    for (let i = 0; i < all.length; i += n) got.push(...cut(all.subarray(i, i + n)));
    assert.deepEqual(got.map(String), want, `in pieces of ${n}`);
  }
  assert.deepEqual(logLines(true)(Buffer.from('tty line\r\n\nlast\n')).map(String), ['tty line', '', 'last']); // no frames with a TTY
  assert.deepEqual(logLines(false)(Buffer.from('not frames at all\nsecond\n')).map(String), ['not frames at all', 'second']); // shown as it is
  const long = logLines(true), big = Buffer.alloc(70000, 'x');
  assert.deepEqual(long(big).map(l => l.length), [65536]); // a line with no end is cut, not kept growing
  assert.deepEqual(long(Buffer.from('\n')).map(l => l.length), [70000 - 65536]);
  const huge = logLines(false), h = Buffer.alloc(8); h[0] = 1; h.writeUInt32BE(0xffffffff, 4); // a frame said to be 4 GB reserves nothing
  assert.deepEqual(huge(Buffer.concat([h, Buffer.from('a\n')])).map(String), ['a']);
  assert.equal(logStamp(Buffer.from('2026-01-01T00:00:01.123456789Z text')), '2026-01-01T00:00:01.123456789Z');
  assert.equal(logStamp(Buffer.from('text 2026-01-01T00:00:01.123456789Z')), '');
  assert.equal(logStamp(Buffer.alloc(0)), '');
}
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
// a stop, and a restart that waits like one, gives a database a minute, or the longer time the container asks for itself
{ const { stopTime } = require('./server.js'); assert.deepEqual([{}, { StopTimeout: 10 }, { StopTimeout: 300 }, { StopTimeout: -1 }].map(Config => stopTime({ Config })), [60, 60, 300, -1]); }
// `docker` is the function that talks to Docker: a function that calls it must not have a variable of that name, which would be called in its place
{ const src = fs.readFileSync(__dirname + '/server.js', 'utf8').replace(/\r/g, '');
  for (const m of src.matchAll(/^(?:async )?function (\w+)[^]*?^}/gm)) assert(!/\b(?:let|const|var)\b[^;\n]*[\s,]docker\s*=[^=>]/.test(m[0]) || !/\bdocker\(/.test(m[0]), m[1]); }
// Newer versions: other tags of the same image, the registry's answers, and what the daily check does with them.
{
  const { refParts, version, newerOf, tokenUrl, nextPage, retag, autoStep, validPolicy, shownVersions, tagLists } = require('./server.js');
  const HUB = 'https://index.docker.io/v1/';
  assert.deepEqual(refParts('nginx:1.25.3'), { at: HUB, host: 'registry-1.docker.io', repo: 'library/nginx', name: 'nginx', tag: '1.25.3' });
  assert.deepEqual(refParts('docker.io/grafana/grafana'), { at: HUB, host: 'registry-1.docker.io', repo: 'grafana/grafana', name: 'docker.io/grafana/grafana', tag: 'latest' });
  assert.deepEqual(refParts('ghcr.io/o/app:v2.0'), { at: 'ghcr.io', host: 'ghcr.io', repo: 'o/app', name: 'ghcr.io/o/app', tag: 'v2.0' });
  assert.deepEqual(refParts('localhost:5000/app'), { at: 'localhost:5000', host: 'localhost:5000', repo: 'app', name: 'localhost:5000/app', tag: 'latest' });
  // by digest or id there is no tag; a name that would leave the registry's /v2/<repo>/ is no name
  for (const bad of ['nginx@sha256:' + 'a'.repeat(64), 'nginx:1.2@sha256:' + 'a'.repeat(64), 'ghcr.io/o/../x:1', 'ghcr.io/o//x', 'ghcr.io/O/x:1', 'evil.test/a?b:1', 'evil.test/a#b', '', null, 7]) assert.equal(refParts(bad), null, String(bad));

  assert.deepEqual(version('1.2.3').n, [1, 2, 3]);
  assert.deepEqual(version('v1.2').n, [1, 2, 0]);
  assert.notEqual(version('1.2.3').shape, version('v1.2.3').shape);
  assert.notEqual(version('1.2.3').shape, version('1.2').shape);
  assert.notEqual(version('1.2.3').shape, version('1.2.3-alpine').shape);
  // cannot tell: no numbers, one number, builds and pre-releases whose order the name does not say
  for (const no of ['latest', 'stable', '16', '20241231', '1.2.3-ls45', '1.3.0-rc1', '1.2.3-alpine3.19', 'version-1.2.3', '1.2.3.4', '1.2.', 'nightly-1.2.3', '']) assert.equal(version(no), null, no);

  const tags = ['latest', '1.2.2', '1.2.3', '1.2.4', '1.2.10', '1.3.0', '1.3.0-rc1', '1.9.1', '1.9.1-alpine', '2.0.0', '2.1.0-beta', 'v3.0.0', '3.0', 7, null];
  assert.deepEqual(newerOf('1.2.3', tags), { tag: '1.2.3', patch: '1.2.10', minor: '1.9.1', major: '2.0.0' });
  // a skipped version leaves out the older ones with it, or they would come one after the other; the fixes of its own line still come
  assert.deepEqual(newerOf('1.2.3', tags, '2.0.0'), { tag: '1.2.3', patch: '1.2.10', minor: '1.9.1', major: null });
  assert.deepEqual(newerOf('1.2.3', tags, '1.2.10'), { tag: '1.2.3', patch: null, minor: '1.9.1', major: '2.0.0' });
  assert.deepEqual(newerOf('1.2.3', tags, '1.9.1'), { tag: '1.2.3', patch: '1.2.10', minor: null, major: '2.0.0' });
  assert.equal(newerOf('1.2.3', tags, '1.2.4').patch, '1.2.10');
  assert.deepEqual(newerOf('15.4', ['15.5', '17.1', '17.2'], '17.2'), { tag: '15.4', patch: null, minor: '15.5', major: null }); // 17.2 failed: not 17.1 the next night
  assert.equal(newerOf('15.4', ['15.5', '17.1', '17.2', '17.3'], '17.2').major, '17.3');
  for (const other of ['v3.0.0', '1.2.2', 'latest', '']) assert.deepEqual(newerOf('1.2.3', tags, other), newerOf('1.2.3', tags), other); // not of its kind, or behind it
  {
    const { tagStays, fixedTag, ranOnce } = require('./server.js');
    // the daily check writes no tag for Homeport, for a stack it cannot write in, or for a stack with something stopped in it
    const st = [{ name: 'a', stack: 's', state: 'running' }, { name: 'job', stack: 's', state: 'exited', done: true }, { name: 'b', stack: 't', state: 'running' }, { name: 'c', stack: 't', state: 'exited' }, { name: 'd', state: 'exited' }];
    assert.deepEqual(st.map(c => tagStays(c, st)), [false, false, true, true, false]);
    assert.equal(tagStays({ name: 'h', self: true, state: 'running' }, st), true);
    assert.equal(tagStays({ ...st[0], fixed: true }, st), true);
    assert.equal(fixedTag('web', 'nginx:1.25.3', 's', 'services:\n  web:\n    image: nginx:1.25.3\n'), null);
    assert.match(fixedTag('web', 'nginx:1.25.3', 's', null), /^web is part of the stack s, which Homeport does not have the Compose file of/);
    assert.match(fixedTag('web', 'nginx:1.25.3', 's', 'services:\n  web:\n    image: nginx:${TAG}\n'), /does not name nginx:1\.25\.3 in so many words/);
    // finished, or stopped by someone: Docker would not start it again, and another service waits for its end or it ran briefly
    const job = (policy, mins, labels = {}) => ({ Config: { Labels: labels }, HostConfig: { RestartPolicy: { Name: policy } }, State: { StartedAt: '2026-01-01T00:00:00Z', FinishedAt: new Date(Date.UTC(2026, 0, 1) + mins * 60e3).toISOString() } });
    const mine = { 'com.docker.compose.project': 's', 'com.docker.compose.service': 'init' }, app = on => [{ Labels: { 'com.docker.compose.project': 's', 'com.docker.compose.depends_on': on } }];
    assert.equal(ranOnce(job('no', 1), []), true);
    assert.equal(ranOnce(job('on-failure', 1), []), true);
    assert.equal(ranOnce(job('no', 600), []), false); // a service stopped with compose after ten hours
    assert.equal(ranOnce(job('unless-stopped', 1), []), false);
    assert.equal(ranOnce(job('always', 1, mine), app('init:service_completed_successfully:false')), false);
    assert.equal(ranOnce(job('no', 600, mine), app('db:service_healthy:true,init:service_completed_successfully:false')), true);
    assert.equal(ranOnce(job('no', 600, mine), app('init:service_started:false')), false);
    assert.equal(ranOnce(job('no', 600, mine), [{ Labels: { 'com.docker.compose.project': 'other', 'com.docker.compose.depends_on': 'init:service_completed_successfully:false' } }]), false);
    assert.equal(ranOnce({}, []), false);
  }
  assert.deepEqual(newerOf('2.0.0', tags), { tag: '2.0.0', patch: null, minor: null, major: null });
  assert.deepEqual(newerOf('1.9.0-alpine', tags), { tag: '1.9.0-alpine', patch: '1.9.1-alpine', minor: '1.9.1-alpine', major: '1.9.1-alpine' });
  assert.deepEqual(newerOf('2.9', tags), { tag: '2.9', patch: null, minor: null, major: '3.0' });
  assert.equal(newerOf('latest', tags), null);
  assert.equal(newerOf('1.2.3-ls45', ['1.2.4-ls46']), null);

  // the token is asked where the registry says, over https only, for this repository and nothing the header names
  assert.equal(tokenUrl('Bearer realm="https://auth.docker.io/token",service="registry.docker.io",scope="repository:other/thing:push"', 'library/nginx'), 'https://auth.docker.io/token?service=registry.docker.io&scope=repository%3Alibrary%2Fnginx%3Apull');
  assert.equal(tokenUrl('bearer realm="https://ghcr.io/token?x=1"', 'o/app'), 'https://ghcr.io/token?x=1&scope=repository%3Ao%2Fapp%3Apull');
  for (const bad of ['Bearer realm="http://auth.test/token"', 'Bearer realm="file:///etc/passwd"', 'Bearer realm="https://u:p@auth.test/t"', 'Bearer service="x"', 'Basic realm="https://auth.test/token"', '', null]) assert.equal(tokenUrl(bad, 'o/app'), null, String(bad));

  const first = 'https://ghcr.io/v2/o/app/tags/list?n=1000';
  assert.equal(nextPage('</v2/o/app/tags/list?last=1.2.3&n=1000>; rel="next"', first), 'https://ghcr.io/v2/o/app/tags/list?last=1.2.3&n=1000');
  for (const bad of ['<https://evil.test/v2/o/app/tags/list>; rel="next"', '</admin>; rel="next"', '</v2/o/app/tags/list?last=1>; rel="prev"', '', null]) assert.equal(nextPage(bad, first), null, String(bad));

  // a Compose file: only the very image is moved, wherever it is named in so many words
  const yaml = 'services:\n  web:\n    image: nginx:1.25.3\n  twin:\n    image: "nginx:1.25.3" # the same\r\n  db:\n    image: postgres:16.1\n    environment:\n      NOTE: "image: nginx:1.25.3"\n  other:\n    image: nginx:1.25.30\n';
  assert.equal(retag(yaml, 'nginx:1.25.3', 'nginx:1.26.0'), yaml.replace('image: nginx:1.25.3\n', 'image: nginx:1.26.0\n').replace('"nginx:1.25.3" #', '"nginx:1.26.0" #'));
  // from a variable, or written another way: not guessed
  assert.equal(retag('services:\n  web:\n    image: nginx:${TAG}\n', 'nginx:1.25.3', 'nginx:1.26.0'), null);
  assert.equal(retag('services:\n  web:\n    image: docker.io/library/nginx:1.25.3\n', 'nginx:1.25.3', 'nginx:1.26.0'), null);
  assert.equal(retag('services:\n  web:\n    image: a.b/c:1.0\n', 'aXb/c:1.0', 'a.b/c:1.1'), null);
  assert.equal(retag('services:\n  web:\n    image: a/b:1.0\n', 'a/b:1.0', 'a/b:$&$1'), 'services:\n  web:\n    image: a/b:$&$1\n');

  // the daily check. Without a policy: only its own tag's newer image, and only when ticked, as before
  const v = { tag: '1.2.3', patch: '1.2.4', minor: '1.3.0', major: '2.0.0' }, day = 86400e3, now = 100 * day;
  assert.deepEqual(autoStep(undefined, v, true, 'sha256:a', now), { seen: { 'sha256:a': now }, same: true });
  assert.deepEqual(autoStep(undefined, v, false, 'sha256:a', now), { seen: {} });
  assert.deepEqual(autoStep({ policy: 'tell', delay: 0 }, v, false, undefined, now), { seen: {} });
  assert.equal(autoStep({ policy: 'patch', delay: 0 }, v, false, undefined, now).to, '1.2.4');
  assert.equal(autoStep({ policy: 'minor', delay: 0 }, v, true, 'sha256:a', now).to, '1.3.0');
  assert.equal(autoStep({ policy: 'all', delay: 0 }, v, false, undefined, now).to, '2.0.0');
  // nothing in reach: its own tag's image is still taken; cannot tell (no versions): the same
  assert.deepEqual(autoStep({ policy: 'patch', delay: 0 }, { ...v, patch: null }, true, 'sha256:a', now), { seen: { 'sha256:a': now }, same: true });
  assert.deepEqual(autoStep({ policy: 'all', delay: 0 }, null, false, undefined, now), { seen: {} });
  // never: not even when everything updates by itself
  assert.deepEqual(autoStep({ policy: 'never', delay: 0 }, v, true, 'sha256:a', now), { seen: {} });
  // days of delay count from when Homeport first saw it; another version starts anew; a date in the future is not believed
  assert.deepEqual(autoStep({ policy: 'minor', delay: 3 }, v, false, undefined, now), { seen: { '1.3.0': now } });
  assert.deepEqual(autoStep({ policy: 'minor', delay: 3, seen: { '1.3.0': now - 2 * day } }, v, false, undefined, now), { seen: { '1.3.0': now - 2 * day } });
  assert.deepEqual(autoStep({ policy: 'minor', delay: 3, seen: { '1.3.0': now - 3 * day } }, v, false, undefined, now), { seen: { '1.3.0': now - 3 * day }, to: '1.3.0' });
  assert.deepEqual(autoStep({ policy: 'minor', delay: 3, seen: { '1.2.9': now - 9 * day } }, v, false, undefined, now), { seen: { '1.3.0': now } });
  assert.deepEqual(autoStep({ policy: 'minor', delay: 3, seen: { '1.3.0': now + 9 * day } }, v, false, undefined, now), { seen: { '1.3.0': now } });
  assert.deepEqual(autoStep({ policy: 'tell', delay: 2, seen: { 'sha256:a': now - day } }, v, true, 'sha256:a', now), { seen: { 'sha256:a': now - day } });

  assert(validPolicy({ policy: 'minor', delay: 0 }) && validPolicy({ policy: 'never', delay: 90, skip: 'v1.3.0-alpine' }));
  for (const bad of [null, {}, { policy: 'major', delay: 0 }, { policy: 'all' }, { policy: 'all', delay: -1 }, { policy: 'all', delay: 1.5 }, { policy: 'all', delay: '3' }, { policy: 'all', delay: 91 }, { policy: 'all', delay: 0, skip: '../x' }, { policy: 'all', delay: 0, skip: 7 }]) assert(!validPolicy(bad), JSON.stringify(bad));

  // what the page is given: from the lists already asked for, nobody is asked here
  for (const t of ['1.2.3', '2.0.0']) tagLists.set('registry-1.docker.io/library/nginx:' + t, { t: Date.now(), tags });
  tagLists.set('ghcr.io/o/down:1.0.0', { t: Date.now(), tags: null });
  const list = [{ name: 'web', image: 'nginx:1.2.3' }, { name: 'held', image: 'nginx:1.2.3' }, { name: 'top', image: 'nginx:2.0.0' }, { name: 'ls', image: 'lscr.io/linuxserver/sonarr:latest' }, { name: 'down', image: 'ghcr.io/o/down:1.0.0' },
    { name: 'new', image: 'ghcr.io/o/unasked:1.0.0' }, { name: 'id', image: 'sha256:' + 'a'.repeat(64) }, { name: 'homeport', image: 'nginx:1.2.3', self: true }];
  assert.deepEqual(shownVersions(list, { held: { policy: 'tell', delay: 0, skip: '2.0.0' } }), {
    web: { tag: '1.2.3', to: '2.0.0', big: true }, held: { tag: '1.2.3', to: '1.9.1', big: false }, top: { tag: '2.0.0', to: null, big: false },
    ls: { why: 'tag', tag: 'latest' }, down: { why: 'registry', tag: '1.0.0' } });
  tagLists.clear();
}

// more to send a message about: the rules, what they say of a reading, and what is said of an app that fell
{ const { validAlerts, alertChecks, downLetter, justUp, restarted, watch } = require('./server.js'), GB = 1024 ** 3;
  const r = (on, at, mins) => ({ on, at, mins }), rules = (o = {}) => ({ appMem: r(true, 90, 5), cpu: r(true, 80, 10), mem: r(true, 90, 10), temp: r(true, 70, 5), disk: { on: true, at: 10 }, ...o });
  assert.ok(validAlerts(rules()) && validAlerts(rules({ temp: r(false, 120, 1440), disk: { on: false, at: 90 } })));
  for (const bad of [null, {}, [], rules({ cpu: undefined }), rules({ cpu: r('on', 80, 10) }), rules({ cpu: r(true, 0, 10) }), rules({ cpu: r(true, 101, 10) }), rules({ cpu: r(true, 80.5, 10) }), rules({ cpu: r(true, '80', 10) }), rules({ cpu: r(true, 80, 0) }), rules({ cpu: r(true, 80, 1441) }), rules({ cpu: { on: true, at: 80 } }),
    rules({ temp: r(true, 29, 5) }), rules({ temp: r(true, 121, 5) }), rules({ disk: { on: true, at: 0 } }), rules({ disk: { on: true, at: 91 } }), rules({ disk: { at: 10 } })]) assert.ok(!validAlerts(bad), JSON.stringify(bad));
  const host = { cpu: 81, mem: 9 * GB, memTotal: 10 * GB, temp: 70 }, apps = [{ name: 'a', mem: 0.95 * GB, memLimit: GB }, { name: 'b', mem: 9.5 * GB, memLimit: 10 * GB }, { name: 'c', mem: 0.5 * GB, memLimit: GB }, { name: 'stopped' }];
  const said = alertChecks(rules(), host, apps);
  assert.deepEqual(said.map(c => `${c.key} ${c.ok} ${c.long}`), ['cpu false 600000', 'mem true 600000', 'temp true 300000', 'app a false 300000', 'app b false 300000', 'app c true 300000']); // at the value is not above it
  assert.match(said[3].text, /of its limit of 1\.0 GB/); assert.match(said[4].text, /no limit of its own/); // which memory it is measured against
  assert.deepEqual(alertChecks(rules({ cpu: r(false, 80, 10), appMem: r(false, 90, 5) }), { ...host, temp: null }, apps).map(c => c.key), ['mem']); // off, or no sensor: not looked at
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(i => watch('rule-long', i > 5, 1e6 + i * 60e3, 300e3)), [null, null, null, null, null, 'bad', null]); // told after its own five minutes, not two
  assert.deepEqual(downLetter('x', 'Exited (137) 2 minutes ago', { oom: true, restarts: 3 }), ['x ran out of memory', 'It was stopped for using more memory than it may have, or than the server has. Restarts so far: 3.']);
  assert.deepEqual(downLetter('x', 'Exited (1) 2 minutes ago', { oom: false, restarts: 0 }), ['x is down', 'Its state: Exited (1) 2 minutes ago. Its logs in Homeport say more.']);
  assert.equal(downLetter('x', 'Dead', null)[0], 'x is down'); // gone before it could be asked
  assert.deepEqual(['Up 5 seconds', 'Up 1 second', 'Up Less than a second', 'Up 12 seconds (health: starting)', 'Up About a minute', 'Up 5 minutes', 'Exited (0) 5 seconds ago', 'Up 5 secondsx'].map(justUp), [true, true, true, true, false, false, false, false]);
  const H = 3600e3, M = 60e3, runs = (counts, step, oom) => { let w; return counts.map((n, i) => (w = restarted(w, n, 10 * H + i * step, oom)).tell); };
  assert.deepEqual(runs([0, 1, 2, 3, 4, 5], M), [false, false, false, true, false, false]); // three starts within the hour, said once
  assert.deepEqual(runs([5, 6, 7, 8, 9, 10, 11, 12], 30 * M), Array(8).fill(false)); // one that does its work and ends twice an hour is not falling
  assert.deepEqual(runs([0, 3, 6, 9, 12], 31 * M), [false, true, false, true, false]); // while it goes on: again only after an hour
  assert.deepEqual(runs([7, 7, 8], M), [false, false, false]); // what it counted before it was first seen is no news
  assert.deepEqual(runs([0, 1, 1, 2], M, true), [false, true, false, false]); // out of memory: the first time is enough
  assert.ok(restarted(undefined, 2, 10 * H, true).tell); // already so when first seen
  assert.deepEqual(runs([0, 1, 2, 0, 1, 2], M), Array(6).fill(false)); // started by hand: counted from nothing again
  { const w = restarted(restarted(undefined, 0, 10 * H), 3, 10 * H + M, false, true); assert.ok(!w.tell && !w.told && restarted(w, 4, 10 * H + 2 * M).tell); } // counted towards "is down": that message says it; told later if it only goes on restarting
  const { watchRule } = require('./server.js'), every10s = (bad, n) => Array.from({ length: n }, (_, i) => watchRule('rule-peaks', !bad(i), 5e6 + i * 10e3, 10 * M)).filter(Boolean);
  assert.deepEqual(every10s(i => i % 30 === 0, 360), []); // one reading above every five minutes for an hour is not ten minutes above
  assert.deepEqual(every10s(i => i >= 360 && i < 440 || i === 445, 800), ['bad', 'ok']); // ten minutes without a break: said once; a dip after that does not end it, ten right minutes do
}
// backups that should be there and are not, as when their disk is not mounted: the weekly clean-up deletes nothing then
{ const { lostBackups } = require('./server.js'), f = '2026-01-01_00-00-00.tar.gz', app = (key, files, plan = null) => ({ key, plan, files: files.map(file => ({ file })) });
  assert.equal(lostBackups([app('c-a', [f]), app('c-b', [f], { on: true }), app('c-c', [], { on: false })], { 'c-a': { file: f } }), 0);
  assert.equal(lostBackups([], { 'c-a': { file: f } }), 1); // the one from before an update: no folder
  assert.equal(lostBackups([app('c-a', ['2026-02-02_00-00-00.tar.gz'])], { 'c-a': { file: f }, 'c-x': null }), 1); // not that file
  assert.equal(lostBackups([app('c-b', [], { on: true })], {}), 1); // backed up every day, and none is there
}
// following a log: asked again from the second of the newest line sent, so what was written while nobody listened is not lost
{ const { logSince } = require('./server.js');
  assert.equal(logSince('2026-01-01T00:00:01.999999999Z', 5), 1767225601);
  assert.equal(logSince('', 5), 5);
}
// weekly clean-up: only what the Space view calls spare, older than the days set, a week after the last one
{ const { validClean, cleanDue, oldSpare } = require('./server.js'), D = 864e5, now = 100 * D;
  assert.ok(validClean({ on: true, days: 30 }) && validClean({ on: false, days: 1 }));
  for (const c of [null, {}, { on: 'yes', days: 30 }, { on: true, days: 0 }, { on: true, days: 1.5 }, { on: true, days: '30' }, { on: true, days: 3651 }, { on: true }]) assert.ok(!validClean(c), JSON.stringify(c));
  assert.ok(!cleanDue({ on: false, days: 30, last: 0 }, now) && !cleanDue({ on: true, days: 30, last: now - 7 * D + 1 }, now) && cleanDue({ on: true, days: 30, last: now - 7 * D }, now));
  const img = (id, days, o) => ({ id, t: now - days * D, spare: true, ...o });
  const list = [img('old', 31), img('edge', 30), img('new', 29), img('used', 90, { spare: false }), img('saved', 90, { spare: false, saved: ['app'] }), img('kept', 90, { spare: false, kept: true }), img('nodate', 0, { t: 0 }), img('odd', 90, { spare: 'yes' })];
  assert.deepEqual(oldSpare(list, 30, now).map(i => i.id), ['old', 'edge']);
  assert.deepEqual(oldSpare(list, 365, now), []);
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
for (const yes of ['variables', 'variables/shown', 'stacks/media/variables']) assert.ok(FORWARD.test('/api/on/0123abcd/api/' + yes), yes); // the server's variables, on the server picked
for (const no of ['servers', 'config', 'status', 'wallpaper', 'on/0123abcd/api/stats', '../api/servers', 'statsx']) assert.ok(!FORWARD.test('/api/on/0123abcd/api/' + no), no);

// moving an app: the database starts first, a used folder is told from an empty one, tiles follow, big shared folders aren't ticked
{
  const c = (service, deps, NetworkMode = 'x') => ({ name: service, service, deps, host: { NetworkMode } });
  assert.deepEqual(inOrder([c('web', ['db', 'cache']), c('side', [], 'container:web'), c('cache', ['db']), c('db', [])]).map(x => x.name), ['db', 'cache', 'web', 'side']);
  assert.equal(inOrder([c('a', ['b']), c('b', ['a'])]).length, 2); // a loop ends
  // a whole stack: started with the database first, stopped the other way round, and only what the button changes
  const d = (name, state, deps = '', more = {}, mode = 'media_default') => ({ Id: name.padEnd(64, '0'), Names: ['/' + name], State: state, HostConfig: { NetworkMode: mode },
    Labels: { 'com.docker.compose.project': 'media', 'com.docker.compose.service': name, 'com.docker.compose.depends_on': deps, ...more } });
  const list = [d('web', 'running', 'db:service_healthy:true,cache:service_started:false'), d('side', 'exited', '', {}, 'container:' + 'web'.padEnd(64, '0')), d('cache', 'paused', 'db:service_started:false'), d('db', 'exited'),
    d('job', 'exited', '', { 'com.docker.compose.oneoff': 'True' }), { ...d('else', 'running'), Labels: { 'com.docker.compose.project': 'other' } }, { Id: 'ab'.repeat(32), Names: ['/alone'], State: 'running' }, null];
  const plan = what => stackPlan(list, 'media', what).map(x => x.name);
  assert.deepEqual(plan('start'), ['db', 'side']); // not the paused one, not the one made by "compose run"
  assert.deepEqual(plan('stop'), ['web', 'cache']);
  assert.deepEqual(plan('restart'), ['db', 'cache', 'web', 'side']);
  assert.equal(stackPlan(list, 'media', 'stop')[0].id, 'web'.padEnd(64, '0'));
  assert.deepEqual(stackPlan(list, 'nothing', 'stop'), []);
  assert.deepEqual(stackPlan(null, 'media', 'stop'), []);
  assert.deepEqual(stackPlan([{ Id: 'a'.repeat(64), State: 'running', Labels: { 'com.docker.compose.project': 'x' } }], 'x', 'stop'), [{ id: 'a'.repeat(64), name: '' }]); // no name, no labels to trip on
  // the containers on another's network: by its id, the start of it, or its name; never itself, never one named like the start of an id
  const id = 'ab12'.repeat(16), ct = (Id, name, net, State = 'running', Labels) => ({ Id, Names: ['/' + name], State, HostConfig: { NetworkMode: net }, Labels });
  const all = [ct(id, 'vpn', 'bridge'), ct('1'.repeat(64), 'a', 'container:' + id), ct('2'.repeat(64), 'b', 'container:' + id.slice(0, 12), 'exited'), ct('3'.repeat(64), 'c', 'container:vpn', 'running', { 'com.docker.compose.project': 'media', 'com.docker.compose.service': 'c' }),
    ct('4'.repeat(64), 'd', 'container:other'), ct('5'.repeat(64), 'e', 'host'), ct('6'.repeat(64), 'f', 'container:ab12'), ct('7'.repeat(64), 'g', 'container:vpn', 'running', { 'com.docker.compose.project': 'media', 'com.docker.compose.service': '--volumes' }), ct('8'.repeat(64), 'h')];
  assert.deepEqual(behind({ Id: id, Name: '/vpn' }, all).map(r => [r.name, r.on, r.ran, r.stack, r.service]), [['a', 'vpn', true, undefined, undefined], ['b', 'vpn', false, undefined, undefined], ['c', 'vpn', true, 'media', 'c'], ['g', 'vpn', true, undefined, undefined]]);
  assert.deepEqual(behind(all[0], all).map(r => r.name), ['a', 'b', 'c', 'g']); // from Docker's list too
  const named = [...all, ct('9'.repeat(64), id.slice(0, 12), 'bridge')]; // a container whose name is the start of that id: it is the one meant
  assert.deepEqual(behind({ Id: id, Name: '/vpn' }, named).map(r => r.name), ['a', 'c', 'g']);
  assert.deepEqual(behind(named[9], named).map(r => r.name), ['b']);
  assert.deepEqual(behind({ Id: '4'.repeat(64), Name: '/d' }, all), []);
}
{ // an app that heals itself: restarted after two minutes unhealthy, three times an hour, then one alert, and left alone until it was well
  const h = {}, min = 60e3, at = m => heal(h, 1e9 + m * min);
  assert.deepEqual([0, 1, 2].map(at), [null, null, 'restart']);
  assert.deepEqual([3, 4, 5, 6, 7, 8].map(at), [null, null, 'restart', null, null, 'restart']); // each restart gives it two minutes again
  assert.deepEqual([9, 10, 11, 12, 30].map(at), [null, null, 'alert', null, null]);
  assert.deepEqual([62, 66, 69, 122, 600].map(at), [null, null, null, null, null]); // still unhealthy hours later: no restart, no second message
  assert.equal(h.tries.length, 3);
  Object.assign(h, { wrong: 0, told: false }); // well for a while, or started by someone, as watchApps notes it
  assert.deepEqual([700, 701, 702, 703].map(at), [null, null, 'restart', null]);
  Object.assign(h, { wrong: 0, told: false });
  assert.deepEqual([704, 706, 708, 709, 711, 712, 714, 715].map(at), [null, 'restart', null, null, 'restart', null, 'alert', null]); // unwell again at once: three an hour still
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
{ // a late backup: a plan that is on, and nothing newer than a day and a half, counted from when the plan was set if that is later
  const h = 3600e3, now = 1e12, plan = { on: true, time: '03:00', keep: 7, copy: [], skip: [] };
  assert(!overdue(plan, now - 36 * h, now, 0) && overdue(plan, now - 36 * h - 1, now, 0));
  assert(!overdue({ ...plan, on: false }, now - 99 * h, now, 0) && !overdue(null, 0, now, 0) && !overdue({ ...plan, keep: 0 }, 0, now, 0));
  assert(overdue({ ...plan, since: now - 37 * h }, undefined, now, now) && !overdue({ ...plan, since: now - 35 * h }, undefined, now, 0));
  assert(!overdue({ ...plan, since: now - h }, now - 99 * h, now, 0) && overdue({ ...plan, since: now - 40 * h }, now - 99 * h, now, now), 'a plan just turned on waits for its first night');
  assert(!overdue(plan, undefined, now, now - 35 * h) && overdue(plan, undefined, now, now - 37 * h) && !overdue({ ...plan, since: 'x' }, undefined, now, now));
}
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
  {
    // updates that wait: told once for each new image, again when the registry has yet another
    const { msgKinds, waiting, weekly } = require('./server.js');
    assert.deepEqual(msgKinds({ url: 'x' }), { updates: false, weekly: false }); // as saved before there were kinds: only what went wrong, as then
    assert.deepEqual(msgKinds({ kinds: { updates: false, weekly: true } }), { updates: false, weekly: true });
    assert.deepEqual(msgKinds({ kinds: { updates: true, weekly: false } }), { updates: true, weekly: false });
    assert.deepEqual(msgKinds({ kinds: 'no' }), { updates: false, weekly: false });
    assert.deepEqual(msgKinds({ kinds: { updates: 1, weekly: 1 } }), { updates: false, weekly: false });
    const list = [{ name: 'a', image: 'x' }, { name: 'b', image: 'x' }, { name: 'c', image: 'y' }, { name: 'd', image: 'z' }];
    const up = { x: true, y: false, z: null, gone: true }, dig = { x: 'sha256:1', y: 'sha256:2', gone: 'sha256:9' };
    const first = waiting(list, up, dig, {});
    assert.deepEqual(first, { names: ['a', 'b'], told: { x: 'sha256:1' } }); // not the one no container here runs
    assert.deepEqual(waiting(list, up, dig, first.told), { names: [], told: first.told }); // the next night: nothing again
    assert.deepEqual(waiting(list, up, { ...dig, x: 'sha256:3' }, first.told), { names: ['a', 'b'], told: { x: 'sha256:3' } });
    assert.deepEqual(waiting(list, { x: null }, dig, first.told), { names: [], told: first.told }); // the registry did not answer: not forgotten
    assert.deepEqual(waiting(list, { x: false }, dig, first.told), { names: [], told: {} }); // updated: forgotten
    assert.deepEqual(waiting(list.slice(2), up, dig, first.told), { names: [], told: {} }); // its containers update by themselves
    assert.deepEqual(waiting(list, up, dig, 'junk').names, ['a', 'b']);
    assert.deepEqual(waiting(list, up, dig, { x: 5 }).names, ['a', 'b']);
    assert.deepEqual(waiting(list, { x: true }, {}, {}), { names: [], told: {} }); // no digest known: nothing to remember it by
    // a newer version tag is written about too, once for each, next to the newer image of the same tag
    const ver = { a: { tag: '1.2.3', to: '1.3.0' }, b: { tag: '1.2.3', to: null }, c: { why: 'tag', tag: 'latest' } };
    const both = waiting(list, up, dig, {}, ver);
    assert.deepEqual(both, { names: ['a (version 1.3.0)', 'b'], told: { 'to x': '1.3.0', x: 'sha256:1' } });
    assert.deepEqual(waiting(list, up, dig, both.told, ver), { names: [], told: both.told });
    assert.deepEqual(waiting(list, up, dig, both.told, { ...ver, a: { tag: '1.2.3', to: '1.4.0' } }).names, ['a (version 1.4.0)']);
    assert.deepEqual(waiting(list, up, dig, both.told, {}).told, both.told); // versions not looked for yet, or the registry silent: not forgotten
    assert.deepEqual(waiting(list, up, dig, both.told, { a: { why: 'registry', tag: '1.2.3' } }).told, both.told);
    assert.deepEqual(waiting(list, up, dig, both.told, { a: { tag: '1.3.0', to: null }, b: { tag: '1.3.0', to: null } }).told, { x: 'sha256:1' }); // moved there: forgotten
    assert.deepEqual(waiting(list, up, dig, {}, { a: { tag: '1.2.3', to: 7 } }).names, ['a', 'b']);
    const now = Date.UTC(2026, 0, 12), day = 86400e3, ev = (d, what, name) => ({ t: now - d * day, what, name });
    const text = weekly([ev(1, 'updated', 'a'), ev(2, 'updated', 'b'), ev(8, 'updated', 'old'), ev(1, 'failed', 'c: The new version did not work: no answer. The version from before runs again.'),
      ev(3, 'failed', 'd: no room'), ev(1, 'signin', ''), null, { t: now, what: 'updated' }],
      [{ name: 'a', files: [{ t: now - day }, { t: now - 2 * day }, { t: now - 9 * day }] }, { name: 'e', files: [] }], [{ free: 5 * 1024 ** 3, total: 10 * 1024 ** 3 }], now);
    assert.equal(text, 'Updated by themselves: 2 (a, b)\nPut back after an update that did not work: 1 (c)\nOther things that failed: 1\nBackups made and read back: 2 (a)\nFree on the disk: 5.0 GB of 10.0 GB\nActivity in Homeport has the rest.');
    assert.equal(weekly([], [], [], now), 'Updated by themselves: none\nPut back after an update that did not work: none\nOther things that failed: none\nBackups made and read back: none\nActivity in Homeport has the rest.');
  }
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
  // one made from a backup: the mode and the owner it had there
  fs.writeFileSync(put, 'key'); assert(fileWork({ roots, path: '/config/sub/key', put, was: 'any', size: 3, own: [0o600, process.getuid(), process.getgid()] }).t); assert.equal(fs.statSync(app + '/sub/key').mode & 0o7777, 0o600);
  fs.writeFileSync(put, 'run'); assert(fileWork({ roots, path: '/config/sub/hook', put, was: 'any', size: 3, own: [0o755, process.getuid(), process.getgid()] }).t); assert.equal(fs.statSync(app + '/sub/hook').mode & 0o7777, 0o755);
  assert.equal(write('/config/sub', 'x', 'any').status, 409);
  // put back from a backup: the file written over is beside it until the new one is whole, and is what stays when the writing fails
  const back = (text, size = Buffer.byteLength(text)) => { fs.writeFileSync(put, text); return fileWork({ roots, path: '/config/conf', put, was: 'any', size, keep: true }); }, spare = app + '/conf.before-put-back';
  assert(back('six').t && fs.readFileSync(app + '/conf', 'utf8') === 'six' && !fs.existsSync(spare) && fs.statSync(app + '/conf').ino === was.ino);
  const cut = back('seven', 1.5); // a size that cannot be set: it fails after the file was written
  assert(cut.status === 502 && cut.error.includes('conf.before-put-back') && fs.readFileSync(spare, 'utf8') === 'six' && !fs.existsSync(spare + '.part'));
  fs.writeFileSync(spare + '.part', 'half'); // one left by an attempt cut short stays the one kept, and half a copy is never it
  assert(back('eight', 1.5).error && fs.readFileSync(spare, 'utf8') === 'six');
  assert(back('nine').t && fs.readFileSync(app + '/conf', 'utf8') === 'nine' && !fs.existsSync(spare));
  fs.symlinkSync(base + '/secret', spare); assert.equal(back('ten').status, 409); assert.equal(fs.readFileSync(base + '/secret', 'utf8'), 'no'); fs.rmSync(spare); // a link under that name may lead anywhere
  assert.deepEqual(list('/config').list.filter(x => x.file).map(x => x.name).filter(n => n.startsWith('conf')), ['conf']);
  assert.equal(fileWork({ roots, path: '/config/big', put, was: '', size: 2 ** 60 }).status, 507);
  assert(!fs.existsSync(app + '/big'));
  fs.rmSync(base, { recursive: true });
}

// Stacks made by something else: where their Compose file is looked for, and what applying it would change.
{
  const { adoptPlans, findPlans, managerMounts, adoptDiff, unsetVars, composeOf, hostPath } = require('./server.js');
  for (const p of ['/', '', 'opt/x', '/opt/../etc', '/opt/x/', '/a:b', '/a,b', '/a\nb', '/a\0', 5, null]) assert(!hostPath(p), String(p));
  assert(hostPath('/opt/stacks/my app'));
  const L = (dir, files, env) => ({ 'com.docker.compose.project.working_dir': dir, 'com.docker.compose.project.config_files': files, ...(env && { 'com.docker.compose.project.environment_file': env }) });
  // the label first, then the folders CasaOS and Dockge keep theirs in
  const plain = adoptPlans('media', L('/srv/media', '/srv/media/compose.yaml,/srv/media/more.yaml', '/srv/media/.env'));
  assert.deepEqual(plain[0], { from: 'label', dir: '/srv/media', as: '/srv/media', files: ['/srv/media/compose.yaml', '/srv/media/more.yaml'], env: ['/srv/media/.env'], at: ['/srv/media/compose.yaml', '/srv/media/more.yaml'], envAt: ['/srv/media/.env'] });
  assert.deepEqual(plain.slice(1).map(p => p.at[0]), ['/var/lib/casaos/apps/media/docker-compose.yml', '/opt/stacks/media/compose.yaml', '/opt/stacks/media/docker-compose.yml', '/opt/stacks/media/docker-compose.yaml', '/opt/stacks/media/compose.yml']);
  // Portainer names its files as its own container sees them: the server's side comes from its data volume
  const mounts = managerMounts([{ Image: 'portainer/portainer-ce:latest', Mounts: [{ Source: '/var/lib/docker/volumes/portainer_data/_data', Destination: '/data' }, { Source: '/var/run/docker.sock', Destination: '/var/run/docker.sock' }] }, { Image: 'nginx', Mounts: [{ Source: '/evil', Destination: '/data' }] }, { Image: 'louislam/dockge:1', Mounts: [{ Source: 'C:\\x', Destination: '/opt/stacks' }] }]);
  assert.deepEqual(mounts, [{ src: '/var/lib/docker/volumes/portainer_data/_data', dst: '/data' }, { src: '/var/run/docker.sock', dst: '/var/run/docker.sock' }]);
  const pt = adoptPlans('wiki', L('/data/compose/5', '/data/compose/5/docker-compose.yml', '/data/compose/5/stack.env'), mounts)[1];
  assert.deepEqual([pt.from, pt.dir, pt.as, pt.at, pt.envAt, pt.files], ['manager', '/var/lib/docker/volumes/portainer_data/_data/compose/5', '/data/compose/5', ['/var/lib/docker/volumes/portainer_data/_data/compose/5/docker-compose.yml'], ['/var/lib/docker/volumes/portainer_data/_data/compose/5/stack.env'], ['/data/compose/5/docker-compose.yml']]);
  assert(!adoptPlans('wiki', L('/database', '/database/c.yml'), mounts).some(p => p.from === 'manager')); // /database is not under /data
  // a manager's folder is never put over what the helper itself runs from: an image can call itself portainer and say any path
  for (const at of ['/usr/local/bin', '/usr', '/bin', '/sbin', '/lib', '/etc', '/root/.docker/cli-plugins', '/root', '/app', '/proc', '/sys', '/dev']) assert(!adoptPlans('tools', L(at, at + '/c.yaml'), [{ src: '/var/lib/docker/volumes/x/_data', dst: at }]).some(p => p.from === 'manager'), at);
  assert(adoptPlans('tools', L('/opt/stacks/tools', '/opt/stacks/tools/c.yaml'), [{ src: '/srv/dockge', dst: '/opt/stacks' }]).some(p => p.from === 'manager' && p.dir === '/srv/dockge/tools'));
  // labels are whatever the container's maker wrote: nothing that is not a plain path on the server is looked at
  for (const bad of [L('/srv/x', '/srv/x/../../etc/shadow'), L('/srv/x', 'compose.yaml'), L('/', '/compose.yaml'), L('/srv/x:/y', '/srv/x/c.yml'), L('/srv/x', ''), L('/srv/x', Array(12).fill('/srv/x/c.yml').join()), {}, null])
    assert(adoptPlans('x', bad).every(p => p.from !== 'label'), JSON.stringify(bad));
  assert.deepEqual(adoptPlans('Bad Name', {}), []);
  // a file outside the stack's folder is read only where the label names it, never through a manager's folder
  assert.deepEqual(adoptPlans('x', L('/data/compose/5', '/data/compose/5/c.yml', '/etc/x.env'), mounts).map(p => p.from).slice(0, 2), ['label', 'casaos']);

  const base = fs.mkdtempSync(require('node:os').tmpdir() + '/homeport-adopt-'), w = (f, t = 'services: {}') => { fs.mkdirSync(require('node:path').dirname(base + f), { recursive: true }); fs.writeFileSync(base + f, t); };
  w('/opt/stacks/media/docker-compose.yml'); w('/srv/wiki/compose.yaml'); w('/srv/wiki/.env', 'A=1'); w('/srv/big/compose.yaml', 'x'.repeat(300)); fs.mkdirSync(base + '/srv/dir/compose.yaml', { recursive: true });
  const got = findPlans(base, [adoptPlans('media', L('/gone', '/gone/compose.yaml')), adoptPlans('wiki', L('/srv/wiki', '/srv/wiki/compose.yaml', '/srv/wiki/.env,/srv/wiki/gone.env')), adoptPlans('big', L('/srv/big', '/srv/big/compose.yaml')), adoptPlans('dir', L('/srv/dir', '/srv/dir/compose.yaml'))], 200);
  assert.deepEqual(got.map(p => p && [p.from, p.at[0], p.env]), [['dockge', '/opt/stacks/media/docker-compose.yml', []], ['label', '/srv/wiki/compose.yaml', ['/srv/wiki/.env']], null, null]);
  fs.rmSync(base, { recursive: true });

  assert.deepEqual(unsetVars('time="x" level=warning msg="The \\"PUID\\" variable is not set. Defaulting to a blank string."\nWARN[0000] The "TZ" variable is not set. Defaulting\nThe "TZ" variable is not set.'), ['PUID', 'TZ']);
  assert.deepEqual(unsetVars(''), []);

  const ct = (service, o = {}) => ({ Config: { Image: 'nginx:1', Env: ['PATH=/bin', 'TZ=Europe/Paris', 'KEY=secret'], Labels: { 'com.docker.compose.service': service } }, HostConfig: { PortBindings: { '80/tcp': [{ HostIp: '', HostPort: '8080' }] } },
    Mounts: [{ Type: 'bind', Source: '/srv/web/html', Destination: '/usr/share/nginx/html' }, { Type: 'volume', Name: 'web_cache', Destination: '/cache' }, { Type: 'volume', Name: 'a'.repeat(64), Destination: '/anon' }], ...o });
  const file = (o = {}) => ({ services: { web: { image: 'nginx:1', environment: { TZ: 'Europe/Paris', KEY: 'secret', UNSET: null }, ports: [{ mode: 'ingress', target: 80, published: '8080', protocol: 'tcp' }],
    volumes: [{ type: 'bind', source: '/srv/web/html/', target: '/usr/share/nginx/html' }, { type: 'volume', source: 'cache', target: '/cache' }], ...o } }, volumes: { cache: { name: 'web_cache' } } });
  assert.deepEqual(adoptDiff(file(), [ct('web')]), []); // the same: applying it makes nothing again
  // a ./folder that came out as another place is the case that would start an app on an empty folder
  assert.deepEqual(adoptDiff(file({ volumes: [{ type: 'bind', source: '/homeport/data/html', target: '/usr/share/nginx/html' }] }), [ct('web')]),
    [{ service: 'web', what: 'folder', into: '/usr/share/nginx/html', was: '/srv/web/html', now: '/homeport/data/html' }, { service: 'web', what: 'folder', into: '/cache', was: 'web_cache', now: '' }]);
  assert.deepEqual(adoptDiff(file({ image: 'nginx:2', ports: [], environment: { TZ: 'UTC', KEY: 'other' } }), [ct('web'), ct('db')]),
    [{ service: 'web', what: 'image', was: 'nginx:1', now: 'nginx:2' }, { service: 'web', what: 'ports', was: '8080:80/tcp', now: '' }, { service: 'web', what: 'env', names: ['TZ', 'KEY'] }, { service: 'db', what: 'gone' }]);
  assert(!JSON.stringify(adoptDiff(file({ environment: { KEY: 'other' } }), [ct('web')])).includes('secret')); // names, never values
  assert.deepEqual(adoptDiff(file(), []), [{ service: 'web', what: 'new' }]);
  // compose's answer has a plain dollar sign written as two; Docker's has one
  assert.deepEqual(adoptDiff(file({ environment: { KEY: 'pa$$word' }, command: ['echo $$HOME'] }), [ct('web', { Config: { ...ct('web').Config, Env: ['KEY=pa$word'], Cmd: ['echo $HOME'] } })]), []);
  // label=disable is Docker's own on a privileged container, not something the file left out
  assert.deepEqual(adoptDiff(file({ privileged: true, security_opt: ['seccomp:unconfined'] }), [ct('web', { HostConfig: { ...ct('web').HostConfig, Privileged: true, SecurityOpt: ['seccomp=unconfined', 'label=disable'] } })]), []);
  assert.deepEqual(adoptDiff(file(), [ct('web', { HostConfig: { ...ct('web').HostConfig, SecurityOpt: ['label=disable'] } })]), [{ service: 'web', what: 'start', names: ['security_opt'] }]);
  assert.deepEqual(adoptDiff(null, [ct('web')]), [{ service: 'web', what: 'gone' }]);
  assert.deepEqual(adoptDiff({ services: { web: { image: 'nginx:1', volumes: 'x', ports: null, environment: ['A=1'] } } }, [ct('web', { Mounts: [], HostConfig: {} })]), []); // an answer of another shape does not break it
  // what a container starts with and may do on the server: a file that says other than what runs does not match
  const start = (o, c = {}, img) => (adoptDiff(file(o), [ct('web', c)], img).find(d => d.what === 'start') || { names: [] }).names;
  assert.deepEqual(start({ privileged: true, devices: ['/dev/sda'], cap_add: ['SYS_ADMIN'], pid: 'host', network_mode: 'host', security_opt: ['seccomp:unconfined'], user: '0', command: ['sh'], entrypoint: ['/x'], restart: 'always', userns_mode: 'host', cgroup: 'host', volumes_from: ['db'] }),
    ['privileged', 'cap_add', 'devices', 'security_opt', 'volumes_from', 'pid', 'userns_mode', 'cgroup', 'network_mode', 'restart', 'user', 'command', 'entrypoint']);
  const hard = { Id: 'i1', Image: 'sha256:1', Config: { Image: 'nginx:1', Env: ['TZ=Europe/Paris', 'KEY=secret'], Labels: { 'com.docker.compose.service': 'web' }, User: 'node', Cmd: ['nginx', '-g'], Entrypoint: ['/entry.sh'] }, NetworkSettings: { Networks: { web_default: {}, lan: {} } },
    HostConfig: { PortBindings: { '80/tcp': [{ HostPort: '8080' }] }, Privileged: true, CapAdd: ['CAP_NET_ADMIN'], CapDrop: ['mknod'], Devices: [{ PathOnHost: '/dev/dri', PathInContainer: '/dev/dri', CgroupPermissions: 'rwm' }, { PathOnHost: '/dev/ttyUSB0', PathInContainer: '/dev/tty', CgroupPermissions: 'r' }],
      SecurityOpt: ['no-new-privileges:true'], GroupAdd: ['44'], PidMode: 'container:abc', IpcMode: 'private', CgroupnsMode: 'private', NetworkMode: 'web_default', RestartPolicy: { Name: 'on-failure', MaximumRetryCount: 3 }, ReadonlyRootfs: true } };
  const soft = { privileged: true, cap_add: ['NET_ADMIN'], cap_drop: ['MKNOD'], devices: ['/dev/dri', { source: '/dev/ttyUSB0', target: '/dev/tty', permissions: 'r' }], security_opt: ['no-new-privileges=true'], group_add: [44], pid: 'service:db', restart: 'on-failure:3', read_only: true,
    entrypoint: ['/entry.sh'], networks: { default: null, lan: { ipv4_address: '192.168.1.9' } } };
  const whole = o => ({ ...file({ ...soft, ...o }), networks: { default: { name: 'web_default' }, lan: { name: 'lan' } } }), img = { 'sha256:1': { User: 'node', Cmd: ['nginx', '-g'], Entrypoint: ['/docker-entrypoint.sh'] } };
  assert.deepEqual(adoptDiff(whole(), [{ ...ct('web'), ...hard }], img), []); // written another way, the same; the user and command are the image's
  assert.deepEqual(adoptDiff(whole(), [{ ...ct('web'), ...hard }]), [{ service: 'web', what: 'start', names: ['user', 'command'] }]); // the image is gone: not known to be its own, so not a match
  assert.deepEqual(adoptDiff(whole({ privileged: false, networks: { default: null }, user: 'root', read_only: false, cap_drop: [] }), [{ ...ct('web'), ...hard }], img), [{ service: 'web', what: 'start', names: ['privileged', 'cap_drop', 'read_only', 'networks', 'user'] }]);
  assert.deepEqual(start({ command: null, restart: 'no', network_mode: 'bridge' }, { HostConfig: { PortBindings: { '80/tcp': [{ HostPort: '8080' }] }, NetworkMode: 'bridge', IpcMode: 'shareable', RestartPolicy: { Name: 'no' } }, NetworkSettings: { Networks: { bridge: {} } } }), []);

  // a container started with docker run, as a Compose file
  const run = { Id: 'f'.repeat(64), Name: '/pihole', Config: { Image: 'pihole/pihole:latest', Hostname: 'ffffffffffff', Env: ['PATH=/bin', 'WEBPASSWORD=pa$$word'], Cmd: ['/s6-init'], Labels: { maintainer: 'x', mine: 'yes' }, Tty: false },
    HostConfig: { NetworkMode: 'default', RestartPolicy: { Name: 'unless-stopped' }, Binds: ['/srv/pihole:/etc/pihole', 'pihole_dns:/etc/dnsmasq.d:ro'], PortBindings: { '53/udp': [{ HostIp: '', HostPort: '53' }], '80/tcp': [{ HostIp: '127.0.0.1', HostPort: '8081' }] },
      CapAdd: ['NET_ADMIN'], ShmSize: 67108864, Memory: 536870912, NanoCpus: 1500000000, Privileged: false, Devices: [{ PathOnHost: '/dev/ttyUSB0', PathInContainer: '/dev/ttyUSB0', CgroupPermissions: 'rwm' }], DeviceRequests: [{ Count: -1 }], LogConfig: { Type: 'json-file', Config: {} } },
    Mounts: [], NetworkSettings: { Networks: { bridge: {} } } };
  const made = composeOf(run, { Env: ['PATH=/bin'], Cmd: ['/s6-init'], Labels: { maintainer: 'x' } });
  assert.equal(made.compose, `services:
  pihole:
    image: "pihole/pihole:latest"
    container_name: "pihole"
    environment:
      - "WEBPASSWORD=pa$$$$word"
    labels:
      mine: "yes"
    ports:
      - "53:53/udp"
      - "127.0.0.1:8081:80/tcp"
    volumes:
      - "/srv/pihole:/etc/pihole"
      - "pihole_dns:/etc/dnsmasq.d:ro"
    network_mode: "bridge"
    restart: "unless-stopped"
    cap_add:
      - "NET_ADMIN"
    devices:
      - "/dev/ttyUSB0:/dev/ttyUSB0:rwm"
    mem_limit: 536870912
    cpus: 1.5
volumes:
  pihole_dns:
    external: true
`);
  assert.deepEqual([made.name, made.left], ['pihole', ['GPU']]);
  // limits and modes Compose has a word for are written; what it has none for is named
  const odd = composeOf({ ...run, Config: { ...run.Config, StopTimeout: 90 }, HostConfig: { ...run.HostConfig, DeviceRequests: [], AutoRemove: true, PublishAllPorts: true, PidsLimit: 200, MemorySwap: -1, MemoryReservation: 1048576, CpuQuota: 50000, CpuPeriod: 100000, UTSMode: 'host', UsernsMode: 'host', CgroupnsMode: 'host', OomScoreAdj: -500 } });
  for (const line of ['pids_limit: 200', 'memswap_limit: -1', 'mem_reservation: 1048576', 'cpu_quota: 50000', 'cpu_period: 100000', 'uts: "host"', 'userns_mode: "host"', 'cgroup: "host"', 'oom_score_adj: -500', 'stop_grace_period: "90s"']) assert(odd.compose.includes(`    ${line}\n`), line);
  assert.deepEqual(odd.left, ['--rm', '--publish-all']);
  // Docker refuses a hostname beside the server's own names
  assert(!composeOf({ ...run, Config: { ...run.Config, Hostname: 'nas' }, HostConfig: { ...run.HostConfig, UTSMode: 'host' } }).compose.includes('hostname:'));
  assert(composeOf({ ...run, Config: { ...run.Config, Hostname: 'nas' } }).compose.includes('hostname: "nas"'));
  assert(!/pids_limit|cgroup:|uts:/.test(composeOf({ ...run, HostConfig: { ...run.HostConfig, PidsLimit: -1, CgroupnsMode: 'private', UTSMode: '' } }).compose));
  const own = composeOf({ ...run, HostConfig: { ...run.HostConfig, NetworkMode: 'proxy', Binds: [] }, NetworkSettings: { Networks: { proxy: { IPAMConfig: { IPv4Address: '172.20.0.5' }, Aliases: ['pihole', 'dns'] } } } }).compose;
  assert(own.includes('    networks:\n      proxy:\n        ipv4_address: "172.20.0.5"\n        aliases:\n          - "dns"\n') && own.endsWith('networks:\n  proxy:\n    external: true\n') && !own.includes('network_mode'), own);
  assert(composeOf({ ...run, HostConfig: { ...run.HostConfig, NetworkMode: 'host' }, NetworkSettings: { Networks: { host: {} } } }).compose.includes('network_mode: "host"'));
}

// variables: a stack's .env and the server's own
{
  const { envLines, validEnv, maskEnv, unmaskEnv, usedVars, varUses, envFor, imagesOf, movedFiles, MASK_WAS, sharedOf, withShared } = require('./server.js');
  // a quote closes as compose reads it: never right after a backslash, whatever the kind of quote
  for (const open of ["A='abc\\'", 'A="abc\\\\"', "WIN='\\\\nas\\media\\'\nB=2"]) assert.throws(() => validEnv(open), e => e.status === 400 && /not closed/.test(e.message), open);
  for (const fine of ["A='it\\'s'", 'A="say \\"hi\\""', "A=''", 'A="\\\\nas\\media"', 'A=plain\\']) assert.equal(validEnv(fine), fine);
  // the server's variables a stack takes go with it, and are written in its .env where the other server has none
  const vars = 'DOMAIN=home.example\n# note\nDB_PASSWORD="s3cret"\nTZ=Europe/Paris\nUNUSED=1', media = { name: 'media', compose: 'image: x\nenvironment:\n  - HOST=${DOMAIN}\n  - TZ=${TZ}', env: 'TZ=UTC\nURL=db://${DB_PASSWORD}@db' };
  assert.equal(sharedOf(vars, media), 'DOMAIN=home.example\nDB_PASSWORD="s3cret"'); // TZ is the stack's own
  assert.equal(sharedOf(null, media), '');
  assert.equal(withShared('TZ=UTC\n', 'DOMAIN=home.example\nDB_PASSWORD="s3cret"\nnot a line\nOPEN="x', 'DOMAIN=other.example'), 'TZ=UTC\nDB_PASSWORD="s3cret"\n'); // what this server sets stays this server's
  assert.equal(withShared(null, 'A=1', ''), 'A=1\n');
  assert.equal(withShared(null, '', 'A=1'), null);
  assert.equal(withShared('A=1', 'A=2', null), 'A=1');
  assert.deepEqual(movedFiles({ stack: 'media', files: { compose: 'services: {}', env: 'A=1', shared: 'B=2\nC=3' } }, 'C=9'), { name: 'media', compose: 'services: {}', env: 'A=1\nB=2\n' });
  for (const bad of [5, 'A=1\0', 'x'.repeat(100001)]) assert.equal(movedFiles({ stack: 'media', files: { compose: 'services: {}', shared: bad } }), null);
  const env = '# database\nDB_PASSWORD="s3cret"\n  export TZ=Europe/Paris\r\nDOMAIN = home.example\n\nTLS_KEY="line one\nline two"\nURL=postgres://app:pw@db/app\nEMPTY_TOKEN=';
  assert.deepEqual(envLines(env).filter(e => e.key).map(e => [e.key, e.value]), [['DB_PASSWORD', '"s3cret"'], ['TZ', 'Europe/Paris'], ['DOMAIN', 'home.example'], ['TLS_KEY', '"line one\nline two"'], ['URL', 'postgres://app:pw@db/app'], ['EMPTY_TOKEN', '']]);
  // the lines as they were written, whatever the line ends; refusals name the line and not what is on it
  assert.equal(validEnv(env), env.replace('\r\n', '\n'));
  assert.throws(() => validEnv('A=1\nsecret words'), e => e.status === 400 && /Line 2/.test(e.message) && !/secret/.test(e.message));
  assert.throws(() => validEnv('A=1\nKEY="never closed\nB=2'), e => e.status === 400 && /Line 2/.test(e.message) && /KEY/.test(e.message) && !/never/.test(e.message));
  for (const bad of [undefined, 5, 'A=1\0', 'A: 1', 'JUST_A_NAME', '1A=2', 'x'.repeat(100001)]) assert.throws(() => validEnv(bad), e => e.status === 400, String(bad).slice(0, 20));
  assert.equal(validEnv(''), '');
  // passwords never reach the page, a value over several lines included; an empty one has nothing to hide
  const shown = maskEnv(env);
  assert.equal(shown, '# database\nDB_PASSWORD=(hidden)\n  export TZ=Europe/Paris\nDOMAIN=home.example'.replace('DOMAIN=', 'DOMAIN = ') + '\n\nTLS_KEY=(hidden)\nURL=(hidden)\nEMPTY_TOKEN=');
  assert(!/s3cret|line two|:pw@/.test(shown));
  // sent back as it was shown, it is the file again; a changed line is taken, a hidden one keeps its value
  assert.equal(unmaskEnv(shown, env), validEnv(env));
  assert.equal(unmaskEnv('TZ=UTC\nDB_PASSWORD = (hidden)\nNEW_KEY=abc', env), 'TZ=UTC\nDB_PASSWORD="s3cret"\nNEW_KEY=abc');
  assert.throws(() => unmaskEnv('OTHER_PASSWORD=(hidden)', env), e => e.status === 400 && /OTHER_PASSWORD/.test(e.message));
  assert.throws(() => unmaskEnv('constructor=(hidden)', ''), e => e.status === 400);
  assert.equal(unmaskEnv('NOTE=(hidden) by me', env), 'NOTE=(hidden) by me');
  // the file from before: a password that is another one now is told apart, and comes back as it was
  const before = 'DB_PASSWORD=old\nAPI_KEY=same\nGONE_SECRET=x', now = 'DB_PASSWORD=new\nAPI_KEY=same';
  assert.equal(maskEnv(before, now), `DB_PASSWORD=${MASK_WAS}\nAPI_KEY=(hidden)\nGONE_SECRET=${MASK_WAS}`);
  assert.equal(unmaskEnv(maskEnv(before, now), now, before), before);
  assert.equal(maskEnv(null), '');
  // who asks for a variable
  assert.deepEqual([...usedVars('image: app:${TAG:-latest}\nports: ["$PORT:80"]\nenv: "pa$$word $${NOT}"\nhost: ${DOMAIN}')].sort(), ['DOMAIN', 'PORT', 'TAG']);
  const stacks = [{ name: 'a', compose: 'x: ${DOMAIN} ${TZ}', env: null }, { name: 'b', compose: 'x: ${DOMAIN}', env: 'DOMAIN=mine' }, { name: 'c', compose: 'x: ${URL}', env: 'URL=https://${DOMAIN}' }];
  assert.deepEqual(varUses(['DOMAIN', 'TZ', 'UNUSED'], stacks), { DOMAIN: ['a', 'c'], TZ: ['a'], UNUSED: [] });
  // what the files set is not overruled by Homeport's own environment; what docker needs stays
  assert.deepEqual(envFor({ TZ: 'UTC', PUID: '1000', PATH: '/bin', DOCKER_HOST: 'unix:///x', HOME: '/root' }, ['TZ', 'PATH', 'DOCKER_HOST', 'HOME', 'OTHER']), { PUID: '1000', PATH: '/bin', DOCKER_HOST: 'unix:///x', HOME: '/root' });
  // images: from the text, or from compose's reading of it when variables are in their names
  const yml = 'services:\n  a:\n    image: "nginx:1"\n  b:\n    image: ghcr.io/x/y:${TAG}\n  c:\n    image: nginx:1 # twice\n';
  assert.deepEqual(imagesOf(yml), ['nginx:1']);
  assert.deepEqual(imagesOf(yml, { services: { a: { image: 'nginx:1' }, b: { image: 'ghcr.io/x/y:2' }, c: { image: 'nginx:1' }, d: { build: {} }, e: null, f: { image: 'bad image' } } }), ['nginx:1', 'ghcr.io/x/y:2']);
  assert.deepEqual(imagesOf(yml, { services: 'x' }), ['nginx:1']);
  assert.deepEqual(imagesOf(yml, null), ['nginx:1']);
  // a stack's files in a backup or from another server: taken only whole and under a name that is a stack's
  assert.deepEqual(movedFiles({ stack: 'media', files: { compose: 'services: {}', env: 'A=1' } }), { name: 'media', compose: 'services: {}', env: 'A=1' });
  assert.deepEqual(movedFiles({ stack: 'media', files: { compose: 'services: {}' } }), { name: 'media', compose: 'services: {}', env: null });
  for (const bad of [null, {}, { stack: 'media' }, { stack: '../etc', files: { compose: 'x' } }, { stack: null, files: { compose: 'x' } }, { stack: 'a', files: { compose: ' ' } }, { stack: 'a', files: { compose: 5 } }, { stack: 'a', files: { compose: 'x', env: 5 } }, { stack: 'a', files: { compose: 'x'.repeat(200001) } }, { stack: 'a', files: { compose: 'x', env: 'A=1\0' } }, { stack: 'a', files: 'x' }])
    assert.equal(movedFiles(bad), null, JSON.stringify(bad).slice(0, 60));
}

// release notes: where an image says it comes from, and what is shown of GitHub's answer
{
  const { sourceOf, notesLink, notesOf } = require('./server.js'), S = 'org.opencontainers.image.source', V = 'org.opencontainers.image.version';
  assert.deepEqual(sourceOf({ [S]: 'https://github.com/Owner/app.git', [V]: 'v1.2.3' }), { url: 'https://github.com/Owner/app', repo: 'Owner/app', version: 'v1.2.3' });
  assert.equal(sourceOf({ [S]: 'https://github.com/o/r/tree/main/docker?x=1#y' }).repo, 'o/r');
  assert.equal(sourceOf({ [S]: 'https://www.github.com/o/r.js' }).repo, 'o/r.js');
  assert.deepEqual(sourceOf({ [S]: 'https://gitlab.com/o/r?token=1#x' }), { url: 'https://gitlab.com/o/r', repo: '', version: '' });
  assert.equal(sourceOf({ 'org.opencontainers.image.url': 'https://example.org/' }).url, 'https://example.org/');
  // not a web address, a sign-in in it, too long, labels that are not text
  for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'git@github.com:o/r.git', 'https://user:pw@github.com/o/r', 'https://x/' + 'a'.repeat(600), '', 7, null, ['https://github.com/o/r']]) assert.equal(sourceOf({ [S]: bad }).url, '', String(bad));
  // a name that is not GitHub's, a path that is not a repository or would leave it
  for (const notRepo of ['https://github.com.evil.test/o/r', 'https://github.com/o', 'https://github.com/o/..', 'https://github.com/-o/r', 'https://github.com/o/r%2f..%2f..', 'https://github.com/o/../../users']) assert.equal(sourceOf({ [S]: notRepo }).repo, '', notRepo);
  assert.equal(sourceOf({ [V]: '1.0\n<script>' }).version, '');
  for (const none of [null, undefined, 'x', []]) assert.deepEqual(sourceOf(none), { url: '', repo: '', version: '' });
  assert.equal(notesLink({ [S]: 'https://github.com/o/r' }), 'https://github.com/o/r/releases');
  assert.equal(notesLink({ [S]: 'https://codeberg.org/o/r' }), 'https://codeberg.org/o/r');
  assert.equal(notesLink({}), '');

  const rel = (tag_name, o = {}) => ({ tag_name, name: 'Release ' + tag_name, published_at: '2026-12-01T10:00:00Z', body: 'Fixed\r\nthings', ...o });
  const list = [rel('v2.1.0-rc1', { prerelease: true }), rel('v2.0.0'), rel('v1.9.0', { draft: true }), rel('v1.2.3'), rel('v1.2.2')];
  // the version that runs is among them: what came after it, without drafts and pre-releases
  assert.deepEqual(notesOf(list, '1.2.3'), { since: true, notes: [{ tag: 'v2.0.0', name: 'Release v2.0.0', date: '2026-12-01T10:00:00Z', text: 'Fixed\nthings' }] });
  assert.deepEqual(notesOf(list, 'v2.0.0'), { since: true, notes: [] });
  // unknown version: the newest three
  assert.deepEqual(notesOf(list, '').notes.map(n => n.tag), ['v2.0.0', 'v1.2.3', 'v1.2.2']);
  assert.equal(notesOf(list, '9.9').since, false);
  const nine = [...Array(9)].map((_, i) => rel('v3.' + (9 - i)));
  assert.equal(notesOf(nine, '').notes.length, 3);
  assert.equal(notesOf(nine, '3.1').notes.length, 5);
  // an answer that is not what GitHub sends
  for (const odd of [null, {}, 'x', [null, 5, 'x', {}, { tag_name: 7 }, { tag_name: '' }]]) assert.deepEqual(notesOf(odd, '1'), { since: false, notes: [] });
  const [big] = notesOf([{ tag_name: 't'.repeat(500), name: { a: 1 }, published_at: 'never', body: 'x'.repeat(9000) }], '').notes;
  assert.deepEqual([big.tag.length, big.name, big.date, big.text.length], [101, '', '', 6001]);
}
// Homeport's own settings: sealed with a passphrase, told apart from damage without it, and only known files taken back
{
  const { SELF_JSON, SELFKEY, SFILE, selfKey, selfSeal, selfRead, selfOpen, selfCheck, validSelf, OPEN } = require('./server.js');
  const salt = Buffer.alloc(16, 3), key = selfKey('correct horse', salt), png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(900, 1)]);
  const tiles = { title: 'Home', wallpaper: '', apps: [{ name: 'a', url: 'http://a' }] }, plan = { on: true, time: '03:00', keep: 7, copy: [], skip: [] };
  const files = {
    'config.json': Buffer.from(JSON.stringify(tiles)), wallpaper: png, 'stacks/paper/compose.yaml': Buffer.from('services: {}\n'),
    'backup-plans.json': Buffer.from(JSON.stringify({ 's-paper': plan, '../x': plan, 's-bad': { on: 'yes' } })),
    'sign-in.json': Buffer.from(JSON.stringify({ two: 'ab'.repeat(20), last: 5 })), 'servers.json': Buffer.from(JSON.stringify([{ id: 'abcdef12', name: 'nas', url: 'http://10.0.0.2:3000', password: 'p' }])),
    'self-backup.json': Buffer.from('{"on":true,"time":"03:30","keep":7}'),
    // what the other settings keep: a stack's variables and the server's, who is restarted by itself, which versions are taken, the clean-up
    'stacks/paper/.env': Buffer.from('TZ=Europe/Paris\nKEY="a b"\n'), 'stacks/paper/.env-before': Buffer.alloc(0), 'variables.env': Buffer.from('DOMAIN=example.org\n'),
    'auto-heal.json': Buffer.from('["paper"]'), 'update-policy.json': Buffer.from('{"paper":{"policy":"patch","delay":2}}'), 'clean-up.json': Buffer.from('{"on":true,"days":30,"last":5}'),
    // not taken: outside the folder, unknown, of another shape, not a picture's, work under way
    '../config.json': Buffer.from('{}'), 'stacks/../compose.yaml': Buffer.from('x'), 'stacks/paper/.env.bak': Buffer.from('A=1'), 'variables-before.env': Buffer.from('not a variable'), 'alerts.json': Buffer.from('{"disk":{"on":true,"at":10}}'), 'moving.json': Buffer.from('{}'), 'events.jsonl': Buffer.from('{}'),
    'update-schedule.json': Buffer.from('{"check":"no"}'), 'notify.json': Buffer.from('{"url":"file:///etc/passwd"}'), 'ai-keys.json': Buffer.from('{bad'), 'backup-keys.json': Buffer.from('[{"name":"x","hash":"short"}]'),
  };
  const text = selfSeal(files, key, salt);
  assert(!text.includes('paper') && !text.includes('10.0.0.2')); // nothing of it in the clear
  const back = selfOpen(text, 'correct horse');
  assert.deepEqual(Object.keys(back.files), Object.keys(files));
  assert(back.files.wallpaper.equals(png) && back.key.equals(key) && back.salt.equals(salt));
  assert(selfOpen(text, null, key).files['config.json'].equals(files['config.json'])); // with the key kept for the night
  assert.throws(() => selfOpen(text, 'correct horsf'), /Wrong passphrase/);
  assert.throws(() => selfOpen(selfSeal(files, key, Buffer.alloc(16, 4)), 'correct horse'), /Wrong passphrase/); // the salt is part of the key
  const f = JSON.parse(text), damaged = /not a backup of Homeport's settings/;
  assert.throws(() => selfRead(text.slice(0, -40)), damaged); // cut short
  assert.throws(() => selfRead(JSON.stringify({ ...f, data: f.data.slice(0, -4) + 'AAAA' })), damaged); // changed on the way, seen without the passphrase
  for (const t of ['', '[]', 'null', '{"homeport":"settings"}', JSON.stringify({ ...f, homeport: 2 }), JSON.stringify({ ...f, salt: 'zz' })]) assert.throws(() => selfRead(t), damaged, t);
  assert.equal(selfRead(text).sum, f.sum);
  // what only this server knows stays: where a restore left an app's data, and the plans and rules the file does not name
  { const { selfKeep } = require('./server.js'), moved = { volumes: { db: 'cloud_db-restored-1' }, folders: {} }, own = 'stacks/cloud/renamed.yaml', other = 'stacks/wiki/renamed.yaml', p = { on: true, time: '03:00', keep: 7, copy: [], skip: [] };
    const here = { renamed: { cloud: moved }, plans: { 's-new': p, 's-cloud': { ...p, keep: 3 } }, policies: { cloud: { policy: 'never', delay: 0 } }, stacks: ['cloud'] };
    const out = selfKeep({ 'renamed-folders.json': { cloud: { volumes: {}, folders: {} }, wiki: moved }, 'backup-plans.json': { 's-cloud': p }, 'update-policy.json': { wiki: { policy: 'all', delay: 2 } }, [own]: Buffer.from('old'), [other]: Buffer.from('w'), 'stacks/cloud/compose.yaml': Buffer.from('c') }, here);
    assert.deepEqual(out['renamed-folders.json'], { cloud: moved, wiki: moved });
    assert.deepEqual(out['backup-plans.json'], { 's-new': p, 's-cloud': p }); // the file's own plan of an app wins
    assert.deepEqual(Object.keys(out['update-policy.json']).sort(), ['cloud', 'wiki']);
    assert.deepEqual([own in out, other in out, 'stacks/cloud/compose.yaml' in out], [false, true, true]);
    assert.deepEqual(selfKeep({ 'config.json': 1 }, { renamed: { cloud: moved }, plans: {}, policies: {}, stacks: [] }), { 'config.json': 1 }); } // nothing is added that the file does not hold
  const { signInTake } = require('./server.js'), look = { salt: 'a', hash: 'b' };
  assert.deepEqual(signInTake({ tokens: [] }, { two: 'aa', last: 5, look }), { two: 'aa', last: 5, look }); // a new install takes them
  assert.deepEqual(signInTake({ two: 'bb', last: 9 }, { two: 'aa', last: 5, look }), { look }); // its own two-step stays
  assert.deepEqual(signInTake({ two: 'bb', look: { salt: 'c', hash: 'd' } }, { two: 'aa', look }), {});
  assert.deepEqual(signInTake({}, {}), {});
  const { take, skipped } = selfCheck(back.files);
  assert.deepEqual(Object.keys(take).sort(), ['auto-heal.json', 'backup-plans.json', 'clean-up.json', 'config.json', 'self-backup.json', 'servers.json', 'sign-in.json', 'stacks/paper/.env', 'stacks/paper/.env-before', 'stacks/paper/compose.yaml', 'update-policy.json', 'variables.env', 'wallpaper']);
  assert.deepEqual(take['backup-plans.json'], { 's-paper': plan }); // a plan that is none is left out, the others stay
  assert.deepEqual(take['config.json'], tiles);
  assert.deepEqual(skipped.sort(), ['../config.json', 'ai-keys.json', 'alerts.json', 'backup-keys.json', 'events.jsonl', 'moving.json', 'notify.json', 'stacks/../compose.yaml', 'stacks/paper/.env.bak', 'update-schedule.json', 'variables-before.env']);
  assert.deepEqual(selfCheck({ wallpaper: Buffer.from('<svg/>'), 'stacks/paper/compose.yaml': Buffer.alloc(0), 'sign-in.json': Buffer.from('{"two":"x"}'), 'servers.json': Buffer.from('[{"id":"1"}]'), constructor: Buffer.from('{}') }).take, {});
  for (const n of Object.keys(SELF_JSON)) assert(!/^\/|\.\.|\\/.test(n) && n.endsWith('.json'), n);
  for (const n of ['moving.json', 'moves.json', 'backup-stopped.json', 'before-update.json', 'events.jsonl', 'updates-told.json', 'restore-tests.json']) assert(!Object.hasOwn(SELF_JSON, n), n);
  for (const n of ['auto-heal.json', 'update-policy.json', 'alerts.json', 'clean-up.json']) assert(Object.hasOwn(SELF_JSON, n), n); // every settings file of the server is in it
  assert(validSelf({ on: false, time: '03:30', keep: 7 }) && !validSelf({ on: true, time: '24:00', keep: 7 }) && !validSelf({ on: true, time: '03:30', keep: 0 }) && !validSelf(null));
  // its folder and files are not an app's: the routes of the apps' backups, which a Backup Labs key reads, never reach them
  for (const k of ['homeport', 'homeport@nas-1a2b3c4d']) assert(SELFKEY.test(k) && !APPKEY.test(k), k);
  for (const k of ['homeport@', 'homeport@../x', 's-homeport', 'homeport/x']) assert(!SELFKEY.test(k), k);
  assert(SFILE.test('2026-01-02_03-04-05.homeport') && !BFILE.test('2026-01-02_03-04-05.homeport') && !SFILE.test('2026-01-02_03-04-05.tar.gz') && !SFILE.test('../2026-01-02_03-04-05.homeport'));
  assert(FORWARD.test('/api/on/abcdef12/api/self-backup') && !OPEN.test('/api/self-backup') && !OPEN.test('/api/self-backup/homeport/2026-01-02_03-04-05.homeport'));
}
// one file out of a backup: its list, a file's bytes, a folder as a tar, and when a file may be put back
(async () => {
  const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
  const { tarPath, backupRoots, backupList, listRows, listIn, backupRow, tarPick, backupOut, putTarget, putBackNow } = require('./server.js');
  const raw = s => Buffer.from(s).toString('latin1'); // a name as the tar reader gives it
  for (const p of ['0', '12/a', '0/a b/ț.json', '0/..b/c']) assert.equal(tarPath(raw(p)), p);
  for (const p of ['', '/0/a', '../0/a', '0/../a', '0/..', '0/./a', '0//a', 'x/a', '00/a', '-1/a', '0/a\xff', 'homeport-backup.json']) assert.equal(tarPath(p), null, p);
  const entry = (name, body, type, link, own) => { const [h, ...rest] = tarEntry(name, Buffer.from(body || '')); if (type) h[156] = type.charCodeAt(0); if (link) h.write(link, 157, 'latin1'); if (own) { h.write('0000600\0', 100); h.write('0000007\0', 108); h.write('0000010\0', 116); } h.fill(32, 148, 156); h.write(h.reduce((a, b) => a + b, 0).toString(8).padStart(6, '0') + '\0 ', 148); return [h, ...rest]; };
  const long = '0/' + 'a'.repeat(150), pax = `${`path=${long}`.length + 5} path=${long}\n`, big = require('node:crypto').randomBytes(70000);
  const meta = { homeport: 3, spec: { containers: [{ name: 'web' }, { name: 'db' }], mounts: [{ key: 'bind:/srv/conf', uses: [{ name: 'web', into: '/config/' }, { name: 'db', into: '/c' }] }, { key: 'volume:data', uses: [{ name: 'db', into: '/var/lib/db' }, { name: 7 }, null] }, { key: 'bind:/srv/one.yml', uses: [{ name: 'web', into: '/etc/one.yml' }] }] },
    copy: [], dirs: ['bind:/srv/conf', 'volume:data'], files: { 'bind:/srv/one.yml': Buffer.concat([...tarEntry('one.yml', Buffer.from('a: 1\n')), Buffer.alloc(1024)]).toString('base64'), 'bind:/odd': 5 } };
  const files = Buffer.concat([...entry('0/', '', '5'), ...entry('0/app.yml', 'port: 1\n'), ...entry('0/empty', '', null, null, true), ...entry('0/sub/', '', '5'), ...entry('0/sub/ț.json', '{}'), ...entry('0/sub/twin', '', '1', '0/app.yml'), ...entry('0/sub/to', '', '2', '/etc'),
    ...entry('PaxHeader', pax, 'x'), ...entry('0/short', 'long name'), ...entry('0/../../etc/evil', 'x'), ...entry('1/', '', '5'), ...entry('1/deep/er/db.bin', big), ...entry('1/app.yml', 'other'), Buffer.alloc(1024)]);
  assert.deepEqual(backupRoots(meta), [{ key: 'bind:/srv/conf', dir: true, uses: [{ name: 'web', into: '/config' }, { name: 'db', into: '/c' }] }, { key: 'volume:data', dir: true, uses: [{ name: 'db', into: '/var/lib/db' }] }, { key: 'bind:/srv/one.yml', dir: false, uses: [{ name: 'web', into: '/etc/one.yml' }] }]);
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'hp-')), arc = path.join(dir, '2026-01-02_03-04-05.tar.gz');
  fs.writeFileSync(arc, zlib.gzipSync(Buffer.concat([...tarEntry('homeport-backup.json', Buffer.from(JSON.stringify(meta))), files])));
  fs.writeFileSync(path.join(dir, '2025-01-01_00-00-00.tar.gz.files.gz'), 'of a backup that was deleted');
  const [list, again] = await Promise.all([backupList(arc), backupList(arc)]); // asked twice at once: made once
  assert.equal(list, again); assert.equal(await backupList(arc), list);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['2026-01-02_03-04-05.tar.gz', '2026-01-02_03-04-05.tar.gz.files.gz']);
  { const { backupRow } = require('./server.js'), own = async at => (await backupRow(list, at)).slice(5); assert.deepEqual(await own('0/empty'), [0o600, 7, 8]); assert.deepEqual(await own('0/app.yml'), [0o644, 0, 0]); } // the mode and the owner it had
  const ls = async at => { const r = await listIn(listRows(list), at, 100); return r.list.map(x => x.name + (x.dir ? '/' : x.file ? '' : '?')).sort().join(' '); };
  assert.equal(await ls(''), '0/ 1/ 2');
  assert.equal(await ls('0'), `${'a'.repeat(150)} app.yml empty sub/`); // nothing from the path that leads out
  assert.equal(await ls('0/sub'), 'to? twin ț.json');
  assert.equal(await ls('1'), 'app.yml deep/'); // deep/ is only in its file's path
  assert.equal(await ls('1/deep'), 'er/'); assert.equal(await ls('1/nothing'), '');
  assert.deepEqual(await listIn(listRows(list), '0', 2).then(r => [r.list.length, r.more]), [2, true]);
  assert.deepEqual((await backupRow(list, '1/deep/er/db.bin')).slice(0, 3), ['1/deep/er/db.bin', 'F', 70000]);
  assert.deepEqual((await backupRow(list, '0/sub/twin')).slice(0, 3), ['0/app.yml', 'F', 8]); // a hard link: the file that has the bytes
  assert.deepEqual((await backupRow(list, '2')).slice(0, 3), ['2', 'F', 5]);
  await assert.rejects(backupRow(list, '0/app'), /not in the backup/);
  const all = async it => { const got = []; for await (const c of it) got.push(c); return Buffer.concat(got); };
  for (const [at, want] of [['0/app.yml', 'port: 1\n'], ['1/app.yml', 'other'], ['0/empty', ''], [long, 'long name'], ['0/sub/ț.json', '{}'], ['2', 'a: 1\n']]) assert.equal(String(await all(backupOut(arc, at, false))), want, at);
  assert.ok((await all(backupOut(arc, '1/deep/er/db.bin', false))).equals(big));
  for (const at of ['0/sub', '0/app', '0/etc/evil', '9/x']) await assert.rejects(all(backupOut(arc, at, false)), /not in the backup/, at); // a folder is no file
  const own = n => tarPath(n), chunks = step => (function* () { for (let i = 0; i < files.length; i += step) yield files.subarray(i, i + step); })();
  for (const step of [1, 511, 513, 1e6]) assert.ok((await all(tarPick(chunks(step), own, '1/deep/er/db.bin', false))).equals(big), `tarPick, ${step} at a time`);
  assert.deepEqual(Object.entries(untar(await all(tarPick(chunks(700), own, '0/sub', true)))).map(([k, v]) => [raw(k) === k ? k : Buffer.from(k, 'utf8').toString(), String(v)]), [['0/sub/', ''], ['0/sub/ț.json', '{}'], ['0/sub/twin', ''], ['0/sub/to', '']]);
  const whole = await all(tarPick(chunks(700), own, '0', true)); // with the long name said before its file, and its end
  assert.ok(whole.includes(Buffer.from(pax)) && whole.subarray(-1024).equals(Buffer.alloc(1024)) && !whole.includes(Buffer.from('evil')) && !whole.includes(Buffer.from('other')));
  await assert.rejects(all(tarPick([files.subarray(0, 3000)], own, '1/app.yml', false)), /before its end/);
  await all(tarPick([files.subarray(0, 3000)], own, '0/app.yml', false)); // read no further than the file
  fs.writeFileSync(list, zlib.gzipSync('["0","D",0,0,""]\nnot a row\n'));
  await assert.rejects(ls('0'), /could not be read/); assert.ok(!fs.existsSync(list)); // put aside, made anew when asked again
  assert.equal(await backupList(arc), list); assert.equal(await ls(''), '0/ 1/ 2');
  fs.writeFileSync(arc, Buffer.concat([...tarEntry('homeport-backup.json', Buffer.from('{"homeport":1}')), Buffer.alloc(1024)]));
  fs.rmSync(list); await assert.rejects(backupList(arc), /older Homeport/);
  fs.rmSync(dir, { recursive: true });
  // where it goes in the app as it is now
  const ct = (name, State, ...Mounts) => ({ Id: name + '-id', Names: ['/' + name], State, Mounts });
  const web = ct('web', 'exited', { Type: 'bind', Source: '/srv/conf', Destination: '/config/' }), db = ct('db', 'running', { Type: 'volume', Name: 'data', Source: '/var/lib/docker/volumes/data/_data', Destination: '/var/lib/db' });
  const other = ct('other', 'running', { Type: 'bind', Source: '/srv/conf', Destination: '/x' }), uses = backupRoots(meta);
  assert.deepEqual(putTarget(uses[0].uses, [web, db], [web, db, other]), { id: 'web-id', at: '/config', running: ['other'] }); // another app has the folder too
  assert.deepEqual(putTarget(uses[1].uses, [web, db], [web, db]), { id: 'db-id', at: '/var/lib/db', running: ['db'] });
  assert.deepEqual(putTarget(uses[0].uses, [web], [web]).running, []);
  assert.deepEqual(putTarget(uses[0].uses, [web], [web, { ...other, Labels: { 'homeport.backup': '1' } }]).running, []); // Homeport's own helper on the folder is nobody to stop
  // nor another app that has the folder too: the helper the Files dialog leaves for two minutes must not untick an app's folder in its backup (moveSpec)
  { const { ownHelp } = require('./server.js'); assert.ok(ownHelp({ Labels: { 'homeport.backup': '1' } }) && ownHelp({ Labels: { 'homeport.drill': '1' } }) && !ownHelp(other) && !ownHelp({})); assert.match(fs.readFileSync(__dirname + '/server.js', 'utf8'), /others = new Set\(all\.filter\(c => !list\.includes\(c\) && !ownHelp\(c\)\)/); }
  assert.throws(() => putTarget(uses[2].uses, [web, db], [web, db]), /no longer has the folder/); // its file is no longer given to it
  assert.throws(() => putTarget(uses[1].uses, [web], [web, db]), /no longer has the folder/); // db belongs to another app now
  assert.throws(() => putTarget([], [web], [web]), /no longer has the folder/);
  assert.ok(putBackNow(9e9, false, []) && putBackNow(1024 ** 2, true, ['db']) && !putBackNow(1024 ** 2 + 1, true, ['db']) && !putBackNow(10, false, ['db']));
})().catch(e => { console.error(e); process.exit(1); });

// restore tests: a backup's app as a copy to throw away. Nothing of the running app is shared, nothing reaches out.
{
  const { drillSpec, drillLeaks, drillVerdict, drillDue, drillRoom, validPlan } = require('./server.js');
  const ct = (name, host, more = {}) => ({ id: name, name, service: name.split('-').pop(), deps: [], image: 'img:1', imageId: 'sha256:' + name, cfg: { Env: ['A=1'], Labels: { 'traefik.enable': 'true', 'com.docker.compose.project': 'shop' } }, host, nets: { shop_default: { Aliases: [name, 'db'] } }, running: true, auto: true, ...more });
  const meta = { homeport: 3, dirs: ['volume:shop_db', 'bind:/DATA/shop/www'], copy: ['volume:shop_db', 'bind:/DATA/shop/www', 'bind:/DATA/shop/app.yml'], files: { 'bind:/DATA/shop/app.yml': 'AAAA' }, spec: { name: 'shop', stack: 'shop', root: '/DATA',
    networks: [{ name: 'shop_default', lan: false, make: {} }, { name: 'lan', lan: true, make: {} }],
    mounts: [{ key: 'volume:shop_db', type: 'volume', at: 'shop_db', uses: [{ name: 'shop-db', into: '/var/lib/mysql' }] }, { key: 'bind:/DATA/shop/www', type: 'bind', at: '/DATA/shop/www', uses: [{ name: 'shop-web', into: '/www' }] }, { key: 'bind:/DATA/shop/app.yml', type: 'bind', at: '/DATA/shop/app.yml', uses: [{ name: 'shop-web', into: '/etc/app.yml' }] }],
    containers: [
      ct('shop-db', { NetworkMode: 'shop_default', Binds: ['shop_db:/var/lib/mysql', '/etc/localtime:/etc/localtime:ro'], RestartPolicy: { Name: 'always' }, PortBindings: { '3306/tcp': [{ HostPort: '3306' }] } }, { digest: 'img@sha256:d' }),
      ct('shop-web', { NetworkMode: 'shop_default', Binds: ['/DATA/shop/www:/www:ro', '/DATA/shop/app.yml:/etc/app.yml', '/anon'], Mounts: [{ Type: 'tmpfs', Target: '/tmp' }], RestartPolicy: { Name: 'no' }, PortBindings: { '80/tcp': [{ HostPort: '8080' }] }, PublishAllPorts: true }),
      ct('shop-vpn', { NetworkMode: 'container:shop-web' }, { running: false }),
    ] } };
  const d = drillSpec(meta, 'ab12cd34'), [db, web, vpn] = d.spec.containers, net = 'homeport-drill-ab12cd34';
  assert.equal(d.net, net);
  assert.deepEqual(d.blind, []); // /etc/localtime left out says nothing
  assert.deepEqual(d.spec.networks, [{ name: net, lan: false, subnets: [], make: { Name: net, Driver: 'bridge', Internal: true, Options: { 'com.docker.network.bridge.inhibit_ipv4': 'true' }, Labels: { 'homeport.drill': '1' } } }]);
  assert.equal(d.spec.stack, null); // not one more container of the stack that runs
  assert.equal(d.spec.name, 'shop-drill');
  assert.deepEqual(d.copy, [`volume:${net}-0`, `volume:${net}-1`]); // in the order of the backup's folders
  assert.deepEqual(d.spec.mounts.map(m => [m.type, m.at, m.uses[0].name, m.volume.Labels['homeport.drill']]), [['volume', net + '-0', 'shop-db-drill', '1'], ['volume', net + '-1', 'shop-web-drill', '1']]);
  assert.deepEqual([db.name, web.name, vpn.name], ['shop-db-drill', 'shop-web-drill', 'shop-vpn-drill']);
  assert.deepEqual(db.cfg, { Env: ['A=1'], Labels: { 'homeport.drill': '1' } }); // no label a proxy or Compose would act on
  assert.equal(db.image, 'img@sha256:d'); assert.equal(web.image, 'sha256:shop-web'); // the version it ran, never the tag as it is now
  assert.deepEqual(db.host.Binds, [`${net}-0:/var/lib/mysql`]);
  assert.deepEqual(web.host.Binds, [`${net}-1:/www:ro`, '/anon']); // no folder of the server, the app's own least of all
  assert.deepEqual(web.host.Mounts, [{ Type: 'tmpfs', Target: '/tmp' }]);
  assert.deepEqual(d.files, [{ key: 'bind:/DATA/shop/app.yml', name: 'shop-web-drill', into: '/etc/app.yml' }]);
  for (const c of d.spec.containers) { assert.deepEqual(c.host.PortBindings, {}); assert.equal(c.host.PublishAllPorts, false); assert.equal(c.host.Privileged, false); assert.equal(c.auto, false); }
  assert.deepEqual([db.host.NetworkMode, web.host.NetworkMode, vpn.host.NetworkMode], [net, net, 'container:shop-web-drill']);
  assert.deepEqual(db.nets, { [net]: { Aliases: ['shop-db', 'db'] } }); // found by the names the app's containers call each other
  assert.deepEqual(vpn.nets, {});
  assert.deepEqual(db.host.RestartPolicy, { Name: 'on-failure', MaximumRetryCount: 20 }); assert.deepEqual(web.host.RestartPolicy, { Name: 'no' });
  assert.deepEqual([db.running, vpn.running], [true, false]);
  assert.equal(JSON.stringify(meta).includes('drill'), false); // the backup's own settings are not changed

  // what the copy is not given is said, and never shared with the app that runs
  const odd = structuredClone(meta);
  Object.assign(odd.spec.containers[0].host, { NetworkMode: 'host', Privileged: true, Devices: [{ PathOnHost: '/dev/ttyUSB0' }], PidMode: 'host', IpcMode: 'container:other', VolumesFrom: ['shop-web'], Links: ['x:y'],
    Binds: ['shop_db:/var/lib/mysql', '/var/run/docker.sock:/var/run/docker.sock', '/media/films:/films', 'other_vol:/cache'], Mounts: [{ Type: 'bind', Source: '/media/music', Target: '/music' }, { Type: 'volume', Source: 'shop_db', Target: '/again', ReadOnly: true }] });
  odd.spec.containers[1].nets = { lan: { IPAMConfig: { IPv4Address: '192.168.1.9' } } };
  const o = drillSpec(odd, 'ab12cd34'), oh = o.spec.containers[0].host;
  assert.equal(o.blind.length, 6);
  assert.deepEqual(oh.Binds, [`${net}-0:/var/lib/mysql`]);
  assert.deepEqual(oh.Mounts, [{ Type: 'volume', Source: net + '-0', Target: '/again', ReadOnly: true }]);
  assert.deepEqual([oh.NetworkMode, oh.Privileged, oh.Devices, oh.PidMode, oh.IpcMode, oh.VolumesFrom, oh.Links], [net, false, [], '', '', [], []]);
  assert.deepEqual(o.spec.containers[1].nets, { [net]: { Aliases: ['shop-web', 'web'] } }); // no address on the home network
  assert.equal(JSON.stringify(o.spec).includes('/media/'), false); assert.equal(JSON.stringify(o.spec).includes('docker.sock'), false);
  // settings that are not as Homeport writes them are refused, not guessed at
  const broken = f => { const m = structuredClone(meta); f(m); return () => drillSpec(m, 'ab12cd34'); };
  assert.throws(broken(m => { m.spec.containers[2].host.NetworkMode = 'container:someone-else'; }), /cannot be tested/);
  assert.throws(broken(m => { m.dirs.push('volume:not-in-spec'); }), /cannot be tested/);
  assert.throws(broken(m => { m.spec.containers[0].host = null; }), /cannot be tested/);
  assert.throws(broken(m => { delete m.spec.mounts[0].uses; }), /cannot be tested/);

  // asked of Docker before anything starts
  const made = (h, nets) => ({ HostConfig: { NetworkMode: net, ...h }, NetworkSettings: { Networks: nets || { [net]: {} } } }), ours = ['shop-web-drill', 'abc'];
  assert.equal(drillLeaks(made({}), net, ours), false);
  assert.equal(drillLeaks(made({ NetworkMode: 'none' }, { none: {} }), net, ours), false);
  assert.equal(drillLeaks(made({ NetworkMode: 'container:abc' }, {}), net, ours), false);
  assert.equal(drillLeaks(made({ NetworkMode: 'container:shop-web' }, {}), net, ours), true); // the app that runs
  assert.equal(drillLeaks(made({ PortBindings: { '80/tcp': [{ HostPort: '80' }] } }), net, ours), true);
  assert.equal(drillLeaks(made({ PortBindings: { '80/tcp': null } }), net, ours), true);
  assert.equal(drillLeaks(made({ PublishAllPorts: true }), net, ours), true);
  assert.equal(drillLeaks(made({ Privileged: true }), net, ours), true);
  assert.equal(drillLeaks(made({ NetworkMode: 'host' }, { host: {} }), net, ours), true);
  assert.equal(drillLeaks(made({ NetworkMode: 'bridge' }, { bridge: {} }), net, ours), true);
  assert.equal(drillLeaks(made({}, { [net]: {}, shop_default: {} }), net, ours), true);

  // "could not tell" is not "failed"
  assert.deepEqual(drillVerdict({}), { state: 'ok' });
  assert.equal(drillVerdict({ stage: 'read', error: 'damaged' }).state, 'failed');
  assert.equal(drillVerdict({ stage: 'files', error: 'not whole' }).state, 'failed');
  assert.equal(drillVerdict({ stage: 'files', error: 'write /x: no space left on device' }).state, 'skipped');
  assert.deepEqual(drillVerdict({ stage: 'files', error: 'Docker is not reachable', docker: true }), { state: 'unsure', why: 'Docker is not reachable', again: true }); // Docker's trouble is not the backup's
  assert.equal(drillVerdict({ stage: 'make', error: 'socket hang up', docker: true }).again, true);
  assert.equal(drillVerdict({ stage: 'files', error: 'no space left on device', docker: true }).state, 'skipped');
  assert.equal(drillVerdict({ stage: 'room', error: 'no memory' }).state, 'skipped');
  assert.equal(drillVerdict({ stage: 'read', error: 'no backup yet', full: true }).state, 'skipped');
  assert.deepEqual(drillVerdict({ stage: 'make', error: 'no such image' }), { state: 'unsure', why: 'no such image' });
  assert.equal(drillVerdict({ stage: 'start', error: 'db did not stay up: it stopped (code 1)', log: 'FATAL: database files are incompatible' }).state, 'failed');
  assert.equal(drillVerdict({ stage: 'start', error: 'x', log: 'PASSWORD=hunter2' }).why.includes('hunter2'), false); // a log's secrets stay out of the messages
  for (const log of ["wget: bad address 'example.com'", 'dial tcp: lookup example.com on 127.0.0.11:53: server misbehaving']) assert.equal(drillVerdict({ stage: 'start', error: 'x', log }).state, 'unsure'); // busybox and Go, at Docker's name server on a network with no way out
  const dns = drillVerdict({ stage: 'start', error: 'web did not stay up: it keeps crashing', log: 'Error: getaddrinfo EAI_AGAIN license.example.com' });
  assert.equal(dns.state, 'unsure'); assert.match(dns.why, /no way out/);
  const dev = drillVerdict({ stage: 'start', error: 'x', blind: ['it uses devices of the server, and the copy got none'], log: 'cannot open /dev/ttyUSB0' });
  assert.equal(dev.state, 'unsure'); assert.match(dev.why, /devices/);

  // monthly, from the last try; one that had no room comes back the next night
  const day = 864e5, t0 = Date.UTC(2026, 0, 1, 3);
  assert.equal(drillDue(undefined, t0), true); assert.equal(drillDue({}, t0), true);
  for (const state of ['ok', 'failed', 'unsure']) { assert.equal(drillDue({ last: { t: t0 + 3600e3, state } }, t0 + 29 * day), false); assert.equal(drillDue({ last: { t: t0 + 3600e3, state } }, t0 + 30 * day), true); }
  assert.equal(drillDue({ last: { t: t0 + 3600e3, state: 'skipped' } }, t0 + day), true);
  assert.equal(drillDue({ last: { t: t0 + 3600e3, state: 'unsure', again: true } }, t0 + day), true); // Docker did not answer: the next night
  assert.equal(drillDue({ last: { t: t0 + 3600e3, state: 'skipped' } }, t0 + 2 * 3600e3), false);
  assert.equal(drillRoom(4 * 1024 ** 3, 1024 ** 3), null);
  assert.match(drillRoom(1024 ** 3, 800 * 1024 ** 2), /1\.3 GB.*1024 MB|1\.3 GB/);
  assert.match(drillRoom(100 * 1024 ** 2, 0), /not enough free memory/);
  // off unless asked for, app by app
  const plan = { on: true, time: '03:00', keep: 7, copy: [], skip: [] };
  assert.ok(validPlan(plan) && validPlan({ ...plan, drill: true }) && validPlan({ ...plan, drill: false }) && !validPlan({ ...plan, drill: 'yes' }) && !validPlan({ ...plan, drill: 1 }));
  // what a failed Compose edit leaves: the copy of a container that was here, never started, from before the failure
  const was = [{ Id: 'fbaadc8402ed' + '0'.repeat(52), Name: '/regstack-web-1' }], copy = { Name: '/fbaadc8402ed_regstack-web-1', Created: '2026-12-31T18:11:07.5Z', State: { Status: 'created' } }, then = Date.parse('2026-12-31T18:11:08Z');
  assert.ok(halfMade(copy, was, then) && !halfMade(copy, was, then - 1000) && !halfMade({ ...copy, State: { Status: 'running' } }, was, then) && !halfMade({ ...copy, Name: '/regstack-web-1' }, was, then) && !halfMade({ ...copy, Name: '/aaaaaaaaaaaa_regstack-web-1' }, was, then));
  // a new first number is believed only when its image is not far older than what there is now
  (async () => {
    const { noStrays, newerOf } = require('./server.js'), Y = 365 * 864e5, now = Date.now(), asked = [];
    const ages = { latest: 0, '5.3.2': 0, '4.3.9': 5, '20.04.1': 5.1, '14.3.9': 5, '6.0.0': 0.1, '9.0.0': NaN }, built = async t => { asked.push(t); return now - ages[t] * Y; };
    const real = ['4.3.9', '5.3.2', '14.3.9', '20.04.1', 'latest'], to = async (tag, tags, b = built) => newerOf(tag, await noStrays(tag, tags, b)).major;
    assert.equal(await to('5.3.2', real), null);
    assert.equal(await to('4.3.9', real), '5.3.2'); // as old as the strays itself: `latest` tells
    assert.equal(await to('5.3.2', [...real, '6.0.0']), '6.0.0');
    assert.equal(await to('5.3.2', real.filter(t => t !== 'latest')), null);
    assert.equal(await to('5.3.2', ['5.3.2', '9.0.0', 'latest']), '9.0.0'); // an image that does not say when
    assert.equal(await to('5.3.2', real, async t => t === '20.04.1' || t === '14.3.9' ? 0 : now), null); // gone from the registry
    // a year after plain numbers: from before them, or a project that went over to years
    const age = o => async t => now - o[t] * Y;
    assert.equal(await to('2.8.6', ['2.8.6', '2.8.10', '2021.11.28', '2020.1.1', 'latest'], age({ '2.8.6': 0, latest: 0, '2021.11.28': 5, '2020.1.1': 6 })), '2.8.10');
    assert.equal(await to('2.8.6', ['2.8.6', '2021.11.28', 'latest'], age({ '2.8.6': 0.4, latest: 0, '2021.11.28': 0.5 })), null);
    assert.equal(await to('2.8.6', ['2.8.6', '2021.11.28', 'latest'], age({ '2.8.6': 0, latest: 0, '2021.11.28': NaN })), null);
    assert.equal(await to('10.8.1', ['10.8.1', '2026.6.0', 'latest'], age({ '10.8.1': 2, latest: 0, '2026.6.0': 0.02 })), '2026.6.0');
    assert.equal(newerOf('5.3.2', ['5.3.2', '6.0.0'], '20.04.1').major, '6.0.0'); // a stray that was skipped hides nothing
    // the registry gives its list but no dates: the fixes stay, a new first number does not come
    {
      const { tagsOf, tagLists } = require('./server.js'), real = globalThis.fetch;
      globalThis.fetch = async u => String(u).includes('/tags/list') ? new Response('{"tags":["5.3.2","5.3.3","14.4.0","latest"]}') : new Response('', { status: 429 });
      try { await tagsOf('r.example/o/app:5.3.2'); } finally { globalThis.fetch = real; }
      assert.deepEqual([...tagLists.values()].map(k => k.tags), [['5.3.2', '5.3.3', 'latest']]);
      assert.ok(Date.now() - [...tagLists.values()][0].t >= 30e5);
      tagLists.clear();
    }
    asked.length = 0; await noStrays('5.3.2', ['5.3.2', '5.4.0', 'latest'], built); assert.deepEqual(asked, []); // nobody is asked for nothing
    await assert.rejects(noStrays('5.3.2', real, async () => { throw new Error('429'); }));
  })();
  console.log('ok');
}
{
  const { mergeTiles } = require('./server.js'), t = (...l) => l.map(x => ({ name: x, url: 'http://h/' + x[0] })), names = (...a) => mergeTiles(...a).map(x => x.name).join();
  assert.equal(names(t('a', 'b'), t('b', 'c'), []), 'a,b,c'); // met for the first time: nothing is lost
  assert.equal(names(t('a', 'b', 'c'), t('a', 'b2'), t('a', 'b')), 'a,b2,c'); // added here, changed there
  assert.equal(names(t('a'), t('a', 'b', 'd'), t('a', 'b')), 'a,d'); // taken off here, added there
  assert.equal(names(t('a', 'b2'), t('a'), t('a', 'b')), 'a,b2'); // changed here, taken off there
  assert.equal(names(t('a', 'b2'), t('a', 'b3'), t('a', 'b')), 'a,b2');
  assert.equal(names(t('a', 'b'), t('b', 'a'), t('a', 'b')), 'b,a'); // the order too
  assert.equal(names([...t('a'), ...t('a')], t('a'), t('a')), 'a,a'); // two of one address
}
{
  const { followed } = require('./server.js'), c = (name, port, o) => ({ name, image: `x/${name}:1`, state: 'running', web: { port }, ports: [port], inside: { [port]: 80 }, ...o });
  const A = list => ({ at: 'a', hosts: ['10.0.0.1'], list }), B = list => ({ at: 'b', hosts: ['10.0.0.2'], list }), tile = (name, url) => ({ name, url });
  const apps = [tile('W', 'http://10.0.0.1:8080/ui'), tile('Other', 'http://10.0.0.9:1')], run = (apps, seen, now, t) => { const r = followed(apps, seen, now, t); return [r.apps.map(a => a.url), r.places, r.apps]; };
  const first = run(apps, {}, [A([c('w', 8080)]), B([])], 0), gone = [A([]), B([c('w', 9090)])], urls = apps.map(a => a.url);
  assert.deepEqual(first[0], urls);
  const soon = run(apps, first[1], gone, 1e3);
  assert.deepEqual(soon[0], urls); // an update takes it away for a moment too
  assert.deepEqual(run(apps, soon[1], [A([c('w', 8080)]), gone[1]], 2e3)[1]['10.0.0.1:8080'].gone, undefined); // it was one
  assert.deepEqual(run(apps, soon[1], gone, 200e3)[0], ['http://10.0.0.2:9090/ui', urls[1]]);
  assert.deepEqual(run(apps, soon[1], [gone[0], { ...gone[1], hosts: [] }], 200e3)[0], urls); // the new server's address isn't known here
  assert.deepEqual(run(apps, soon[1], [gone[1]], 200e3)[0], urls); // its server doesn't answer
  assert.deepEqual(run(apps, soon[1], [A([c('w', 8080, { state: 'exited', ports: [], web: undefined, inside: {} })]), gone[1]], 200e3)[0], urls); // only stopped
  assert.deepEqual(run(apps, soon[1], [A([]), B([c('w', 9090, { image: 'y/w:1' })])], 200e3)[0], urls); // another app of that name
  assert.deepEqual(run([...apps, tile('W2', 'http://10.0.0.2:9090/ui')], soon[1], gone, 200e3)[0], [urls[1], 'http://10.0.0.2:9090/ui']); // it has a tile there already
  assert.deepEqual(run(apps, soon[1], [A([]), B([c('w', 443, { web: { ip: '10.0.0.7', port: 443, https: true } })])], 200e3)[0][0], 'https://10.0.0.7/ui');
}
