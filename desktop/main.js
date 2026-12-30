// Homeport as a desktop app: the same engine (../server.js) and page (../public), run on this computer for its window
// alone, with the servers added to it in place of containers of its own.
const { app, BrowserWindow, Menu, dialog, ipcMain, net: web, safeStorage, screen, session, shell } = require('electron');
const { fork, spawn } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { install } = require('./ssh.js');
const update = require('./update.js');

const ENGINE = app.isPackaged ? path.join(process.resourcesPath, 'engine', 'server.js') : path.join(__dirname, '..', 'server.js');
const HOME = app.getPath('userData'), FILE = path.join(HOME, 'app.json');
// { port, seal, sealed, hosts, bounds, max }: the engine's port, its key for the list of servers, the servers' SSH keys, the window
let kept = {};
try { kept = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
const keep = v => { Object.assign(kept, v); fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(kept), { mode: 0o600 }); fs.renameSync(FILE + '.tmp', FILE); };

const KEY = crypto.randomBytes(32).toString('hex'); // the engine's password, another one at each start
let win, engine, origin, leaving = false;

// The key the list of servers is encrypted with, itself kept by the system (Windows' data protection, a Linux keyring).
function sealKey() {
  const can = safeStorage.isEncryptionAvailable();
  if (kept.seal) try { return kept.sealed ? safeStorage.decryptString(Buffer.from(kept.seal, 'base64')) : kept.seal; }
  catch (e) {
    // A keyring that is only locked today must not cost the list: it is given up only when the user says so.
    if (dialog.showMessageBoxSync({ type: 'warning', title: 'Homeport', message: 'The list of servers can\'t be opened', noLink: true, defaultId: 0, cancelId: 0, buttons: ['Close', 'Start with an empty list'],
      detail: `This computer's keyring doesn't give the key it is encrypted with (${e.message}). Unlock the keyring and open Homeport again, or start over and add your servers again.` }) !== 1) { app.exit(1); throw e; }
  }
  const k = crypto.randomBytes(32).toString('hex');
  keep({ seal: can ? safeStorage.encryptString(k).toString('base64') : k, sealed: can });
  return k;
}

const free = port => new Promise(ok => { const s = net.createServer().once('error', () => ok(0)).listen(port, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

// The page keeps its choices (language, order) by address, so the port stays the same as long as it is free.
async function start() {
  const port = kept.port && await free(kept.port) || await free(0);
  if (port !== kept.port) keep({ port });
  origin = `http://127.0.0.1:${port}`;
  engine = fork(ENGINE, [], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'], env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', HOMEPORT_APP: '1', HOMEPORT_DATA: path.join(HOME, 'homeport'),
    HOMEPORT_SEAL: sealKey(), ADMIN_PASSWORD: KEY, PORT: String(port), DOCKER_SOCK: process.platform === 'win32' ? '//./pipe/homeport-has-none' : '/nonexistent/docker.sock' } });
  const from = Date.now();
  engine.once('exit', async code => {
    if (leaving) return;
    if (Date.now() - from < 10e3) { dialog.showErrorBox('Homeport', `Homeport stopped (${code}). Start it again.`); return app.quit(); }
    await start(); win.loadURL(origin);
  });
  await new Promise(ok => engine.once('message', ok));
}

const place = () => ({ bounds: win.getNormalBounds(), max: win.isMaximized() });
function open() {
  // the first time, most of the screen, up to the width the page fills
  const room = screen.getPrimaryDisplay().workAreaSize;
  win = new BrowserWindow({ width: Math.min(2400, Math.round(room.width * .92)), height: Math.min(1400, Math.round(room.height * .92)), ...kept.bounds, minWidth: 420, minHeight: 480, title: 'Homeport', backgroundColor: '#0b1020', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true } });
  win.once('ready-to-show', () => kept.max ? win.maximize() : win.show()); // maximize shows it too
  win.on('close', () => keep(place()));
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F5' || k.control && k.key.toLowerCase() === 'r')) win.reload(); });
  // Chromium skips the page's question at closing (beforeunload) until something was clicked in it: this counts as a click.
  win.webContents.on('did-finish-load', () => win.webContents.executeJavaScript('0', true).catch(() => {}));
  // Apps and links open in the browser; the window shows only Homeport's page.
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//i.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (new URL(url).origin !== origin) e.preventDefault(); });
  win.loadURL(origin);
}

const fromPage = e => { if (new URL(e.senderFrame.url).origin !== origin) throw new Error('Not from Homeport\'s page'); };
ipcMain.handle('pick-key', async e => {
  fromPage(e);
  const r = await dialog.showOpenDialog(win, { defaultPath: path.join(app.getPath('home'), '.ssh'), properties: ['openFile', 'showHiddenFiles'] });
  return r.filePaths[0];
});
ipcMain.handle('quit', e => { fromPage(e); keep(place()); win.destroy(); });
ipcMain.handle('install', (e, o) => {
  fromPage(e);
  return install(o, { get: at => (kept.hosts || {})[at], set: (at, key) => keep({ hosts: { ...kept.hosts, [at]: key } }) }, m => { if (!e.sender.isDestroyed()) e.sender.send('installing', m); });
});

// New versions, on Windows: looked for at the start and every hour, downloaded without a word, and offered once they can be
// installed. Only in a copy its setup installed; on Linux the packages belong to the system.
const UPDATES = process.platform === 'win32' && app.isPackaged && fs.existsSync(path.join(path.dirname(process.execPath), 'Uninstall ' + path.basename(process.execPath)));
const SETUPS = path.join(app.getPath('temp'), 'ProtagonistLabs', 'Homeport');
let ready, looking; // the release whose installer waits on the disk; the check that runs
const fetched = (url, o) => web.fetch(url, { ...o, credentials: 'omit' });
const tell = m => { if (win && !win.isDestroyed()) win.webContents.send('update', m); };
const offer = () => ready && { version: ready.version, note: ready.note };
// What to tell someone who asked: { ready }, { latest } or { failed }.
const look = () => looking ??= (async () => {
  let r;
  try { r = await update.latest(fetched); } catch { return { failed: 'check' }; }
  if (!update.newer(r.version, app.getVersion())) { update.clean(SETUPS); return { latest: true }; }
  if (ready?.version !== r.version) {
    let last;
    try { await update.installer(r, SETUPS, fetched, percent => { if (percent !== last) tell({ version: r.version, percent: last = percent }); }); } catch { return { failed: 'download' }; }
    ready = r; tell({ ready: offer() });
  }
  return { ready: offer() };
})().finally(() => { looking = undefined; });
ipcMain.handle('update', e => { fromPage(e); return UPDATES ? { current: app.getVersion(), ready: offer() } : null; });
ipcMain.handle('update-look', e => { fromPage(e); return UPDATES ? look() : null; });
// Setup closes this copy and opens the new one. Coming back means that nothing was installed.
ipcMain.handle('update-install', async e => {
  fromPage(e);
  if (!ready) return;
  const file = await update.installer(ready, SETUPS, fetched);
  keep(place()); session.defaultSession.flushStorageData();
  await new Promise((ok, no) => spawn(file, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' }).once('error', no).once('exit', ok));
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => { leaving = true; if (engine) engine.kill(); });
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    session.defaultSession.setPermissionRequestHandler((w, what, answer) => answer(what === 'clipboard-sanitized-write'));
    await start();
    // The engine answers only who has its password, and the page never sees it.
    session.defaultSession.webRequest.onBeforeSendHeaders((d, next) => next({ requestHeaders: new URL(d.url).origin === origin ? { ...d.requestHeaders, Authorization: 'Bearer ' + KEY } : d.requestHeaders }));
    open();
    if (UPDATES) { setTimeout(look, 3000); setInterval(look, 3600e3); }
  });
}
