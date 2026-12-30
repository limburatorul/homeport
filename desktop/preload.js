// What the page may ask of the app: to install Homeport over SSH, to update itself, and to close.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('homeportApp', {
  install: o => ipcRenderer.invoke('install', o),
  onInstall: f => { ipcRenderer.on('installing', (e, m) => f(m)); },
  quit: () => ipcRenderer.invoke('quit'),
  pickKey: () => ipcRenderer.invoke('pick-key'),
  update: () => ipcRenderer.invoke('update'),
  lookForUpdate: () => ipcRenderer.invoke('update-look'),
  installUpdate: () => ipcRenderer.invoke('update-install'),
  onUpdate: f => { ipcRenderer.on('update', (e, m) => f(m)); },
});
