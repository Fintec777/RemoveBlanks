const { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, shell } = require('electron');
const path = require('path');
const { readPreferences, writePreferences } = require('./preferences');

let mainWindow = null;
let tray = null;
let quitting = false;
let showInDock = true;

function preferencesPath() {
  return path.join(app.getPath('userData'), 'preferences.json');
}

function applyDockPreference(shouldShowInDock) {
  if (process.platform !== 'darwin') {
    return;
  }

  app.setActivationPolicy(shouldShowInDock ? 'regular' : 'accessory');
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 860,
    height: 620,
    minWidth: 700,
    minHeight: 500,
    title: 'RemoveBlanks',
    icon: path.join(__dirname, 'assets/icons/icon-256.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('close', (event) => {
    if (quitting || process.platform !== 'darwin') {
      return;
    }
    event.preventDefault();
    mainWindow.hide();
  });

  mainWindow.loadFile('index.html');
}

function createTray() {
  const trayPath = process.platform === 'darwin'
    ? path.join(__dirname, 'assets/icons/trayTemplate.png')
    : path.join(__dirname, 'assets/icons/tray.png');
  let trayIcon = nativeImage.createFromPath(trayPath);
  if (trayIcon.isEmpty()) {
    trayIcon = nativeImage.createFromPath(path.join(__dirname, 'assets/icons/icon-256.png'));
  }
  if (process.platform === 'darwin') {
    trayIcon = trayIcon.resize({ width: 18, height: 18 });
    trayIcon.setTemplateImage(true);
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('RemoveBlanks');
  tray.on('click', () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) {
      mainWindow.hide();
      return;
    }
    mainWindow.show();
    mainWindow.focus();
  });

  tray.setContextMenu(Menu.buildFromTemplate([
    {
      label: 'Show App',
      click: () => {
        if (!mainWindow) return;
        mainWindow.show();
        mainWindow.focus();
      }
    },
    {
      label: 'Hide App',
      click: () => {
        if (!mainWindow) return;
        mainWindow.hide();
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        quitting = true;
        app.quit();
      }
    }
  ]));
}

app.whenReady().then(async () => {
  const preferences = await readPreferences(preferencesPath());
  showInDock = preferences.showInDock;
  applyDockPreference(showInDock);

  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
      createTray();
      return;
    }
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' || quitting) {
    app.quit();
  }
});

ipcMain.handle('open-urls', async (_event, urls) => {
  if (!Array.isArray(urls)) {
    return { opened: 0, failed: 0 };
  }

  let opened = 0;
  let failed = 0;
  for (const rawUrl of urls) {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
      continue;
    }

    try {
      await shell.openExternal(rawUrl);
      opened += 1;
    } catch {
      failed += 1;
    }
  }

  return { opened, failed };
});

ipcMain.handle('get-dock-preference', () => ({
  supported: process.platform === 'darwin',
  showInDock
}));

ipcMain.handle('set-dock-preference', async (_event, shouldShowInDock) => {
  if (process.platform !== 'darwin') {
    return { ok: false, error: 'Dock visibility is only supported on macOS.' };
  }

  if (typeof shouldShowInDock !== 'boolean') {
    return { ok: false, error: 'Invalid Dock visibility preference.' };
  }

  const previousValue = showInDock;
  try {
    await writePreferences(preferencesPath(), { showInDock: shouldShowInDock });
    applyDockPreference(shouldShowInDock);
    showInDock = shouldShowInDock;
    return { ok: true, showInDock };
  } catch (error) {
    applyDockPreference(previousValue);
    return { ok: false, error: String(error) };
  }
});
