// Homeport as a desktop app: the same engine (../server.js) and page (../public), run on this computer for its window
// alone, with the servers added to it in place of containers of its own.
const { app, BrowserWindow, Menu, dialog, ipcMain, safeStorage, session, shell } = require('electron');
const { fork } = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { install } = require('./ssh.js');

const ENGINE = app.isPackaged ? path.join(process.resourcesPath, 'engine', 'server.js') : path.join(__dirname, '..', 'server.js');
const HOME = app.getPath('userData'), FILE = path.join(HOME, 'app.json');
// { port, seal, sealed, hosts, bounds }: the engine's port, its key for the list of servers, the servers' SSH keys, the window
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

function open() {
  win = new BrowserWindow({ width: 1280, height: 860, ...kept.bounds, minWidth: 420, minHeight: 480, title: 'Homeport', backgroundColor: '#0b1020', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true } });
  win.once('ready-to-show', () => win.show());
  win.on('close', () => keep({ bounds: win.getNormalBounds() }));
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
ipcMain.handle('quit', e => { fromPage(e); keep({ bounds: win.getNormalBounds() }); win.destroy(); });
ipcMain.handle('install', (e, o) => {
  fromPage(e);
  return install(o, { get: at => (kept.hosts || {})[at], set: (at, key) => keep({ hosts: { ...kept.hosts, [at]: key } }) }, m => { if (!e.sender.isDestroyed()) e.sender.send('installing', m); });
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
  });
}
