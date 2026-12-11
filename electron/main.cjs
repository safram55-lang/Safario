const { app, BrowserWindow, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 980,
    minHeight: 680,
    title: 'SAFARIO',
    autoHideMenuBar: true,
    backgroundColor: '#0b1020',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
    return { action: 'deny' };
  });

  const candidates = [
    path.join(__dirname, '..', 'dist', 'index.html'),
    path.join(app.getAppPath(), 'dist', 'index.html'),
    path.join(process.resourcesPath, 'app', 'dist', 'index.html')
  ];
  const indexFile = candidates.find(candidate => fs.existsSync(candidate));

  if (!indexFile) {
    const details = candidates.map(candidate => candidate + ' – nenalezeno').join('\n');
    const message = 'SAFARIO nenašlo hlavní soubor aplikace.\n\n' + details;
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
      '<!doctype html><html lang="cs"><meta charset="utf-8"><body style="margin:0;background:#0b1421;color:#f4f0e8;font:16px system-ui;padding:40px"><h1>SAFARIO – chyba instalace</h1><pre style="white-space:pre-wrap;color:#f2a4a4">' + message.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])) + '</pre><p>Instalační balíček neobsahuje potřebné soubory aplikace.</p></body></html>'
    ));
    return;
  }

  win.loadFile(indexFile).catch(error => {
    console.error('SAFARIO loadFile error:', { error, indexFile });
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
