const { app, BrowserWindow, shell } = require('electron');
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

  const indexFile = path.join(app.getAppPath(), 'dist', 'index.html');
  win.webContents.on('did-fail-load', (_event, code, description, url) => {
    console.error('SAFARIO failed to load renderer:', { code, description, url, indexFile });
    const message = 'SAFARIO se nepodařilo načíst.\n\n' + description + ' (' + code + ')\n\nSoubor aplikace: ' + indexFile;
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
      '<!doctype html><html lang="cs"><meta charset="utf-8"><body style="margin:0;background:#0b1421;color:#f4f0e8;font:16px system-ui;padding:40px"><h1>SAFARIO – chyba spuštění</h1><pre style="white-space:pre-wrap;color:#f2a4a4">' + message.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])) + '</pre><p>Zkontroluj instalaci aplikace a spusť ji znovu.</p></body></html>'
    ));
  });
  win.loadFile(indexFile).catch(error => {
    console.error('SAFARIO loadFile error:', error);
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
