const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronApp', {
  quit: () => ipcRenderer.send('app:quit'),
  setFullscreen: (enabled) => ipcRenderer.send('app:set-fullscreen', Boolean(enabled)),
  isFullscreen: () => ipcRenderer.invoke('app:is-fullscreen'),
  onFullscreenChange: (callback) => {
    const handler = (_event, isFullscreen) => callback(Boolean(isFullscreen));
    ipcRenderer.on('app:fullscreen-changed', handler);
    return () => ipcRenderer.removeListener('app:fullscreen-changed', handler);
  },
});
