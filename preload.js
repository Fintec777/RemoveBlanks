const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs/promises');

contextBridge.exposeInMainWorld('removeBlanksApi', {
  openUrls: (urls) => ipcRenderer.invoke('open-urls', urls),
  getDockPreference: () => ipcRenderer.invoke('get-dock-preference'),
  setDockPreference: (showInDock) => ipcRenderer.invoke('set-dock-preference', showInDock),
  readTextFile: async (filePath) => {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      return { ok: true, content };
    } catch (error) {
      return { ok: false, error: String(error) };
    }
  }
});
