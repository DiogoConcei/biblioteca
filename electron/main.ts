import { app, BrowserWindow, ipcMain, protocol } from 'electron';
import { fileURLToPath } from 'node:url';
import path from 'path';
import fse from 'fs-extra';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

import { registerHandlers } from './ipc';
import DownloadManager from './services/network/DownloadManager';
import MediaServer from './services/network/MediaServer';
import ImageManager from './services/processing/ImageManager';

// Polyfill para URL.parse (ES2024), necessário para algumas versões do Node.js
if (typeof URL.parse !== 'function') {
  (URL as unknown as { parse: (url: string, base?: string) => URL | null }).parse = (
    url: string,
    base?: string,
  ) => {
    try {
      return new URL(url, base);
    } catch {
      return null;
    }
  };
}

// Registrar o protocolo antes do app estar pronto (obrigatório para alguns tipos de protocolo)
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'lib-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      bypassCSP: true,
      stream: true,
    },
  },
]);

declare global {
  // eslint-disable-next-line no-var
  var storageFolder: string;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let downloadManager: DownloadManager | null = null;
const mediaServer = new MediaServer();

process.env.APP_ROOT = path.join(__dirname, '..');

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron');
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist');

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, 'public')
  : RENDERER_DIST;

let win: BrowserWindow | null;

export function getMainWindow(): BrowserWindow | null {
  return win;
}

export function getDownloadManager(): DownloadManager | null {
  return downloadManager;
}

async function ensureAppFolders() {
  const userDataPath = app.getPath('userData');
  const storageFolder = path.join(userDataPath, 'storage');

  const foldersToCreate = [
    path.join(storageFolder, 'config', 'app'),
    path.join(storageFolder, 'config', 'comic'),
    path.join(storageFolder, 'config', 'book'),
    path.join(storageFolder, 'config', 'manga'),
    path.join(storageFolder, 'user library'),
    path.join(storageFolder, 'data store', 'json files', 'books'),
    path.join(storageFolder, 'data store', 'json files', 'comics'),
    path.join(storageFolder, 'data store', 'json files', 'mangas'),
    path.join(storageFolder, 'data store', 'json files', 'childSeries'),
    path.join(storageFolder, 'data store', 'images files', 'book'),
    path.join(storageFolder, 'data store', 'images files', 'comic'),
    path.join(storageFolder, 'data store', 'images files', 'manga'),
    path.join(
      storageFolder,
      'data store',
      'images files',
      'showcase images',
      'thumbnails',
    ),
    path.join(storageFolder, 'data store', 'images files', 'dinamic images'),
  ];

  await Promise.all(foldersToCreate.map((folder) => fse.mkdirp(folder)));

  global.storageFolder = storageFolder;

  const configFolder = path.join(storageFolder, 'config', 'app');
  const configJsonPath = path.join(configFolder, 'config.json');
  const collectionsJsonPath = path.join(configFolder, 'appCollections.json');
  const historyJsonPath = path.join(
    storageFolder,
    'data store',
    'json files',
    'history.json',
  );

  const fileWrites = [];

  if (!fse.existsSync(configJsonPath)) {
    fileWrites.push(
      fse.writeJson(
        configJsonPath,
        {
          settings: {
            reading_mode: 'single_page',
            zoom: 'fit_width',
            ligth_mode: true,
            full_screen: true,
          },
          metadata: { global_id: 0 },
        },
        { spaces: 2 },
      ),
    );
  }

  if (!fse.existsSync(collectionsJsonPath)) {
    fileWrites.push(
      fse.writeJson(
        collectionsJsonPath,
        [
          {
            name: 'Favoritos',
            description: 'Minhas séries favoritas.',
            coverImage: '',
            series: [],
            updatedAt: new Date().toISOString(),
          },
          {
            name: 'Recentes',
            description: 'Séries lidas recentemente',
            coverImage: '',
            series: [],
            comments: [],
            updatedAt: new Date().toISOString(),
          },
        ],
        { spaces: 2 },
      ),
    );
  }

  if (!fse.existsSync(historyJsonPath)) {
    fileWrites.push(
      fse.writeJson(
        historyJsonPath,
        {
          summaries: [],
          events: [],
        },
        { spaces: 2 },
      ),
    );
  }

  await Promise.all(fileWrites);
}

function registerWindowHandlers() {
  ipcMain.handle('window:minimize', () => {
    win?.minimize();
    return true;
  });

  ipcMain.handle('window:toggle-maximize', () => {
    if (!win) return false;

    if (win.isMaximized()) {
      win.unmaximize();
    } else {
      win.maximize();
    }

    return win.isMaximized();
  });

  ipcMain.handle('window:close', () => {
    win?.close();
    return true;
  });
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC || '', 'electron-vite.svg'),
    frame: false,
    show: false,
    backgroundColor: '#131313',
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      allowRunningInsecureContent: false,
      webSecurity: true,
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  downloadManager = new DownloadManager(win);

  win.once('ready-to-show', () => {
    if (win) {
      win.show();
      win.focus();
    }
  });

  let isClosing = false;

  win.on('close', (event) => {
    if (isClosing) {
      event.preventDefault();
      return;
    }
    isClosing = true;

    event.preventDefault();
    win?.webContents.send('window:before-close');

    const finishClose = () => {
      clearTimeout(fallbackTimer);
      ipcMain.removeListener('window:ready-to-close', finishClose);
      win?.destroy();
    };

    const fallbackTimer = setTimeout(finishClose, 3000);
    ipcMain.once('window:ready-to-close', finishClose);
  });

  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', new Date().toLocaleString());
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
    win = null;
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.whenReady().then(async () => {
  await ensureAppFolders().catch((err) => console.error('Erro folders:', err));
  new ImageManager().clearSuggestedCovers().catch(console.error);

  mediaServer.register();
  registerHandlers();
  registerWindowHandlers();

  createWindow();
});

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/legacy/build/pdf.worker.mjs',
  import.meta.url,
).toString();
