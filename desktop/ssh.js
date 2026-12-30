// Installs Homeport on a Linux machine over SSH: signs in, gets root (sudo when the user isn't root) and runs install.sh.
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { Client } = require('ssh2');

const SCRIPT = path.join(__dirname, 'install.sh');
const quote = s => `'${s.replace(/'/g, `'\\''`)}'`;
const fingerprint = key => 'SHA256:' + crypto.createHash('sha256').update(key).digest('base64').replace(/=+$/, '');

// What went wrong, in the page's words (its T() translates them).
const SAYS = {
  input: 'Check what you typed: a field is empty or has something it can\'t have.',
  linux: 'This is not a Linux machine.',
  arch: 'Homeport needs a 64-bit x86 or ARM processor; this one is {detail}.',
  nodocker: 'Docker could not be installed from this system\'s own packages. Install it as docs.docker.com/engine/install says, then try again.',
  podman: 'The docker command here is Podman\'s. Homeport needs Docker itself.',
  docker: 'Docker does not start here: {detail}',
  exists: 'Homeport is already on this server. Add it with its admin password.',
  port: 'Port {detail} is in use on this server. Choose another one for Homeport.',
  pull: 'Homeport could not be downloaded. The log says why.',
  run: 'Homeport did not start. The log says why.',
  sudo: 'This user may not use sudo, or the password is wrong. Sign in as root, or as a user that may.',
  signin: 'The server did not accept this user and password or key.',
  changed: 'The key of this server is not the one it had last time ({detail} now). If you did not reinstall it, someone may be in between, so nothing was sent.',
  keyfile: 'This key file can\'t be used: {detail}',
  reach: 'The server does not answer: {detail}',
  cut: 'The connection was lost before the end. Try again; what is done already is kept.',
  closed: 'Homeport runs on the server, but {detail} does not answer from here. A firewall may be closing the port.',
};
class Fail extends Error { constructor(code, detail = '') { super(code); this.code_ = code; this.detail = detail; } }

// What the page sent, checked: it goes into a command's input line by line.
function options(o) {
  const s = k => typeof (o || {})[k] === 'string' ? o[k] : '', port = v => /^\d{1,5}$/.test(v) && +v > 0 && +v < 65536;
  const host = s('host').trim(), line = v => !/[\r\n\0]/.test(v);
  if (!/^[\w.:-]{1,253}$/.test(host) || !port(s('port')) || !port(s('web')) || !s('user').trim() || !line(s('password')) || !line(s('admin')) || s('admin').length < 8) throw new Fail('input');
  return { host, port: +s('port'), web: +s('web'), user: s('user').trim(), password: s('password'), admin: s('admin'), key: s('how') === 'key' ? s('key') : '', passphrase: s('passphrase'), trust: s('trust') };
}

// Connects, if the server's key is the `known` one it had before, or the one the user has just said yes to (`trust`).
function connect(o, known) {
  return new Promise((resolve, reject) => {
    let privateKey, seen;
    const right = () => seen === (o.trust || known);
    if (o.key) try { privateKey = fs.readFileSync(o.key); } catch (e) { return reject(new Fail('keyfile', e.message)); }
    const c = new Client();
    c.on('ready', () => resolve({ c, key: seen }));
    c.on('error', e => {
      if (seen && !right()) return reject(Object.assign(new Fail('changed', seen), { trust: seen, known }));
      reject(new Fail(...e.level === 'client-authentication' ? ['signin'] : ['reach', e.message]));
    });
    // some servers ask for the password as a question
    c.on('keyboard-interactive', (n, i, l, prompts, answer) => answer(prompts.map(p => p.echo ? '' : o.password)));
    try {
      c.connect({ host: o.host, port: o.port, username: o.user, readyTimeout: 20e3, keepaliveInterval: 15e3, tryKeyboard: !o.key,
        ...(o.key ? { privateKey, passphrase: o.passphrase || undefined } : { password: o.password }),
        hostVerifier: k => { seen = fingerprint(k); return right(); } });
    } catch (e) { reject(new Fail('keyfile', e.message)); }
  });
}

// Runs one command: its exit code, null when the connection ended first.
function run(c, command, input, line = () => {}) {
  return new Promise((resolve, reject) => {
    c.exec(command, (e, ch) => {
      if (e) return reject(new Fail('reach', e.message));
      let code = null;
      const lines = stream => {
        let rest = '';
        const say = l => { l = l.replace(/^\[sudo\b[^\]]*\][^:]*:\s*/, ''); if (l.trim()) line(l); }; // sudo's own question
        stream.setEncoding('utf8');
        stream.on('data', d => { const all = (rest + d).split(/\r?\n|\r/); rest = all.pop(); all.forEach(say); });
        stream.on('end', () => say(rest));
      };
      lines(ch); lines(ch.stderr);
      ch.on('exit', n => { code = n; });
      ch.on('close', () => { c.off('close', gone); resolve(code); });
      const gone = () => resolve(null);
      c.once('close', gone);
      ch.on('error', () => {}); // the close that follows says it
      ch.end(input);
    });
  });
}

const answers = url => new Promise(ok => {
  const q = http.get(url + '/api/auto', { timeout: 4000 }, r => { r.resume(); ok(r.statusCode === 200); });
  q.on('timeout', () => q.destroy()); q.on('error', () => ok(false));
});

// { done: address } | { trust: key to ask about, changed: why to be careful } | { error, detail, url? }. `hosts` keeps the servers' keys: { get, set }.
async function install(raw, hosts, tell) {
  let c;
  try {
    const o = options(raw), at = `${o.host}:${o.port}`, url = p => `http://${o.host.includes(':') ? `[${o.host}]` : o.host}:${p}`;
    tell({ step: 'Signing in…' });
    const got = await connect(o, hosts.get(at));
    c = got.c; c.on('error', () => {}); // from here the close says it
    hosts.set(at, got.key);
    let who = '', sudo = '', input = '';
    await run(c, 'id -u', '', l => { who = l.trim(); });
    if (who !== '0') {
      if (await run(c, 'sudo -n true', '') !== 0) {
        if (!o.password || await run(c, 'sudo -S true', o.password + '\n') !== 0) throw new Fail('sudo');
        input = o.password + '\n'; // the script skips it if sudo doesn't take it
      }
      sudo = 'sudo -S ';
    }
    let end;
    await run(c, `${sudo}sh -c ${quote(fs.readFileSync(SCRIPT, 'utf8').replace(/\r/g, ''))}`, `${input}homeport-port=${o.web}\nhomeport-pass=${o.admin}\nhomeport-go\n`, l => {
      const m = l.match(/@@(step|fail|done) ?(.*)$/);
      if (!m) return tell({ line: l });
      if (m[1] === 'step') return tell({ step: m[2] });
      end = m[1] === 'done' ? 'done' : new Fail(...m[2].split(/ (.*)/, 2));
    });
    if (!end) throw new Fail('cut');
    if (end !== 'done') { if (end.code_ === 'exists') end.url = url(end.detail || 3000); throw end; }
    tell({ step: 'Waiting for Homeport to answer…' });
    for (let i = 0; i < 20; i++) {
      if (await answers(url(o.web))) return { done: url(o.web) };
      await new Promise(r => setTimeout(r, 1500));
    }
    throw new Fail('closed', url(o.web));
  } catch (e) {
    if (e.trust) return { trust: e.trust, detail: e.trust, changed: e.known ? SAYS.changed : '' };
    if (!(e instanceof Fail)) throw e;
    return { error: SAYS[e.code_] || e.code_, detail: e.detail, ...(e.url && { url: e.url }) };
  } finally { if (c) c.end(); }
}

module.exports = { install, options, quote, SAYS };
