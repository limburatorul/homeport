// New versions of the app on Windows, from the latest GitHub release, as our other apps have them: the installer is only
// downloaded from this repository's release and only run when its size and SHA-256 are the ones GitHub published.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const REPO = 'limburatorul/homeport', NAME = 'homeport-desktop-setup.exe';

// GitHub's answer. A release without an installer that can be trusted is a failed check, not "nothing newer".
function read(r) {
  const version = /^v(\d+\.\d+\.\d+)$/.exec(r.tag_name)?.[1], a = r.assets.find(a => a.name === NAME), sha = /^sha256:([0-9a-f]{64})$/.exec(a?.digest)?.[1];
  if (!version || !sha || !(a.size > 0) || a.browser_download_url !== `https://github.com/${REPO}/releases/download/v${version}/${NAME}`) throw new Error('no installer in the release');
  return { version, url: a.browser_download_url, size: a.size, sha, note: (r.body || '').split('\n').map(l => l.replace(/^[#*\s-]+|\*\*|`/g, '').trim()).find(Boolean) || '' };
}

const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number), i = x.findIndex((n, i) => n !== y[i]); return i >= 0 && x[i] > y[i]; };

async function latest(get) {
  const r = await get(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(30e3) });
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  return read(await r.json());
}

async function right(file, r) {
  if (!fs.existsSync(file) || fs.statSync(file).size !== r.size) return false;
  const h = crypto.createHash('sha256');
  for await (const b of fs.createReadStream(file)) h.update(b);
  return h.digest('hex') === r.sha;
}

// The installer, on the disk and just checked: the one downloaded earlier when it is still right, else downloaded anew.
async function installer(r, folder, get, percent = () => {}) {
  const name = `Homeport-${r.version}-setup.exe`, file = path.join(folder, name), part = file + '.part';
  if (await right(file, r)) return file;
  fs.mkdirSync(folder, { recursive: true });
  const a = await get(r.url, { signal: AbortSignal.timeout(30 * 60e3) });
  if (!a.ok) throw new Error(`GitHub answered ${a.status}`);
  const out = await fs.promises.open(part, 'w');
  let n = 0;
  try { for await (const b of a.body) { if ((n += b.length) > r.size) break; await out.writeFile(b); percent(Math.floor(n * 100 / r.size)); } } finally { await out.close(); }
  if (!await right(part, r)) { fs.rmSync(part); throw new Error('the download is not the file GitHub published'); }
  fs.renameSync(part, file);
  clean(folder, name);
  return file;
}

// Installers that are not needed any more; one that is still in use goes the next time.
function clean(folder, but) {
  if (fs.existsSync(folder)) for (const f of fs.readdirSync(folder)) if (f !== but) try { fs.rmSync(path.join(folder, f)); } catch {}
}

module.exports = { read, newer, latest, installer, clean };
