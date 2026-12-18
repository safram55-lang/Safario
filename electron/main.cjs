const { app, BrowserWindow, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

function startRendererServer() {
  const distDir = path.resolve(__dirname, '..', 'dist');
  const indexFile = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexFile)) {
    throw new Error('Chybí dist/index.html v instalačním balíčku: ' + indexFile);
  }

  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    } catch {
      res.writeHead(400).end('Bad request');
      return;
    }
    const requested = path.resolve(distDir, '.' + pathname);
    if (requested !== distDir && !requested.startsWith(distDir + path.sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    let file = requested;
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = indexFile;
    const type = mimeTypes[path.extname(file).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    });
    fs.createReadStream(file).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ server, url: 'http://127.0.0.1:' + address.port + '/' });
    });
  });
}

async function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 980,
    minHeight: 680,
    title: 'SAFARIO',
    icon: path.join(__dirname, 'safario.png'),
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

  win.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    if (level >= 2) console.error('SAFARIO renderer:', { message, line, sourceId });
  });
  win.webContents.on('did-fail-load', (_event, code, description, url, isMainFrame) => {
    console.error('SAFARIO load failed:', { code, description, url, isMainFrame });
  });

  try {
    const { server, url } = await startRendererServer();
    app.on('before-quit', () => server.close());
    await win.loadURL(url);
  } catch (error) {
    console.error('SAFARIO renderer startup failed:', error);
    const message = String(error?.stack || error);
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(
      '<!doctype html><html lang="cs"><meta charset="utf-8"><body style="margin:0;background:#0b1421;color:#f4f0e8;font:16px system-ui;padding:40px"><h1>SAFARIO – chyba spuštění</h1><pre style="white-space:pre-wrap;color:#f2a4a4">' + message.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])) + '</pre></body></html>'
    ));
  }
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
