const { app, BrowserWindow } = require('electron');
const path = require('path');

async function run() {
  const outPath = path.join(__dirname, '..', 'output', 'ui-preview.png');
  const filePath = path.join(__dirname, '..', 'index.html');

  const win = new BrowserWindow({
    width: 1280,
    height: 900,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  await win.loadFile(filePath);
  await new Promise((resolve) => setTimeout(resolve, 450));

  const image = await win.webContents.capturePage();
  require('fs').mkdirSync(path.join(__dirname, '..', 'output'), { recursive: true });
  require('fs').writeFileSync(outPath, image.toPNG());

  win.destroy();
  app.quit();
}

app.whenReady().then(() => {
  run().catch((err) => {
    console.error(err);
    app.exit(1);
  });
});
