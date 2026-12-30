const assert = require('node:assert');
const fs = require('node:fs');
const { options, quote, SAYS } = require('./ssh.js');

const good = { host: '192.168.1.11', port: '22', user: 'root', how: 'password', password: 'a b', web: '3000', admin: 'longenough', name: '' };
assert.equal(options(good).web, 3000);
for (const bad of [{ host: 'a b' }, { host: '-o x' }, { host: '' }, { port: '0' }, { web: '70000' }, { web: '3000;x' }, { user: ' ' }, { admin: 'short' }, { admin: 'long enough\nhomeport-go' }, { password: 'a\nb' }, { password: 5, admin: 5 }])
  assert.throws(() => options({ ...good, ...bad }), { message: 'input' }, JSON.stringify(bad));
assert.throws(() => options(null), { message: 'input' });
assert.equal(quote("it's"), "'it'\\''s'");

// what the script can say, the app can explain; and every language has the words
const script = fs.readFileSync(`${__dirname}/install.sh`, 'utf8').replace(/^#.*$/gm, ''), codes = [...script.matchAll(/\bfail ([a-z]+)/g)].map(m => m[1]);
assert(codes.length > 10); for (const c of codes) assert(SAYS[c], c);
const words = [...Object.values(SAYS), ...[...script.matchAll(/@@step ([^'"]+?)'/g)].map(m => m[1]), 'Signing in…', 'Waiting for Homeport to answer…'];
const page = fs.readFileSync(`${__dirname}/../public/index.html`, 'utf8');
for (const m of page.matchAll(/data-inapp="([^"]+)"/g)) words.push(m[1]);
for (const f of fs.readdirSync(`${__dirname}/../public/lang`)) {
  const have = JSON.parse(fs.readFileSync(`${__dirname}/../public/lang/${f}`, 'utf8'));
  for (const w of words) assert(have[w], `${f}: ${w}`);
}
// a new version: only this repository's own installer is taken, and only the very file GitHub published
const update = require('./update.js'), crypto = require('node:crypto'), os = require('node:os'), path = require('node:path');
const bytes = Buffer.from('the installer'.repeat(9999)), sha = crypto.createHash('sha256').update(bytes).digest('hex');
const at = 'https://github.com/limburatorul/homeport/releases/download/v1.0.30/homeport-desktop-setup.exe';
const release = (o = {}, r = {}) => ({ tag_name: 'v1.0.30', body: '\n## Homeport **1.0.30** is `new`\n\n- more', assets: [{ name: 'homeport-desktop.deb' }, { name: 'homeport-desktop-setup.exe', size: bytes.length, digest: 'sha256:' + sha, browser_download_url: at, ...o }], ...r });
const r = update.read(release());
assert.deepEqual(r, { version: '1.0.30', url: at, size: bytes.length, sha, note: 'Homeport 1.0.30 is new' });
for (const bad of [release({ digest: null }), release({ digest: 'sha256:12' }), release({ size: 0 }), release({ browser_download_url: 'https://example.com/homeport-desktop-setup.exe' }), release({ name: 'other.exe' }), release({}, { tag_name: 'v1.0.30/..' }), release({}, { tag_name: 'v1.0.31' })])
  assert.throws(() => update.read(bad));
for (const [a, b, yes] of [['1.0.10', '1.0.9', true], ['1.0.9', '1.0.10', false], ['1.0.9', '1.0.9', false], ['2.0.0', '1.9.9', true], ['1.9.9', '2.0.0', false]]) assert.equal(update.newer(a, b), yes, a + ' ' + b);

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'homeport-test-')), seen = [];
  let asked = 0;
  const sends = (body, status = 200) => async () => { asked++; return new Response(body, { status }); };
  try {
    await assert.rejects(update.latest(sends('{}', 403)), /403/);
    assert.equal((await update.latest(sends(JSON.stringify(release())))).version, '1.0.30');
    for (const wrong of [sends(bytes.subarray(1)), sends(Buffer.concat([bytes, bytes])), sends(Buffer.alloc(bytes.length)), sends('', 404)]) {
      await assert.rejects(update.installer(r, dir, wrong));
      assert.deepEqual(fs.readdirSync(dir), []);
    }
    fs.writeFileSync(path.join(dir, 'Homeport-1.0.29-setup.exe'), 'old');
    asked = 0;
    const file = await update.installer(r, dir, sends(bytes), p => seen.push(p));
    assert.deepEqual(fs.readdirSync(dir), ['Homeport-1.0.30-setup.exe']); assert(fs.readFileSync(file).equals(bytes)); assert.equal(seen.at(-1), 100);
    await update.installer(r, dir, sends(bytes)); assert.equal(asked, 1); // it is on the disk already
    fs.writeFileSync(file, Buffer.alloc(bytes.length)); // changed since: never run, fetched again
    await update.installer(r, dir, sends(bytes)); assert.equal(asked, 2); assert(fs.readFileSync(file).equals(bytes));
    update.clean(dir); assert.deepEqual(fs.readdirSync(dir), []);
  } finally { fs.rmSync(dir, { recursive: true }); }
  console.log('ok');
})();
