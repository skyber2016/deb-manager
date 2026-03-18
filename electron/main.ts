import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import * as path from 'path';
import * as https from 'https';
import * as fs from 'fs';
import * as os from 'os';
import { exec } from 'child_process';
import { registerPackageHandlers } from './ipc/package-handlers';

let mainWindow: BrowserWindow | null = null;
const isDev = !app.isPackaged;
const ANGULAR_DEV_URL = 'http://localhost:4200';
const GITHUB_REPO = 'skyber2016/deb-manager';
const APP_VERSION = app.getVersion();

interface GitHubRelease {
  tag_name: string;
  name: string;
  body: string;
  assets: { name: string; browser_download_url: string; size: number }[];
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 800,
    minHeight: 600,
    title: 'Deb Manager',
    icon: path.join(__dirname, '..', 'assets', 'logo.png'),
    backgroundColor: '#0a0e17',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (isDev) {
    mainWindow.loadURL(ANGULAR_DEV_URL);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'deb-manager', 'browser', 'index.html');
    mainWindow.loadFile(indexPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function handleFileArg(): string | null {
  const args = process.argv.slice(isDev ? 2 : 1);
  const debFile = args.find((arg) => arg.endsWith('.deb') && !arg.startsWith('-'));
  return debFile ?? null;
}

function httpsGet(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = https.get(url, { headers: { 'User-Agent': 'DebManager' } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        httpsGet(res.headers.location!).then(resolve).catch(reject);
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve(data));
    });
    request.on('error', reject);
    request.setTimeout(15000, () => {
      request.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

function downloadFile(url: string, destPath: string, onProgress?: (percent: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = https.get(url, { headers: { 'User-Agent': 'DebManager' } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        downloadFile(res.headers.location!, destPath, onProgress).then(resolve).catch(reject);
        return;
      }
      if (res.statusCode !== 200) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }

      const totalBytes = parseInt(res.headers['content-length'] || '0', 10);
      let downloadedBytes = 0;
      const file = fs.createWriteStream(destPath);

      res.on('data', (chunk: Buffer) => {
        downloadedBytes += chunk.length;
        if (totalBytes > 0 && onProgress) {
          onProgress(Math.round((downloadedBytes / totalBytes) * 100));
        }
      });

      res.pipe(file);
      file.on('finish', () => file.close(() => resolve()));
      file.on('error', (err) => {
        fs.unlink(destPath, () => { });
        reject(err);
      });
    });
    request.on('error', reject);
    request.setTimeout(300000, () => {
      request.destroy();
      reject(new Error('Download timeout'));
    });
  });
}

function compareVersions(current: string, latest: string): boolean {
  const clean = (v: string) => v.replace(/^v/, '');
  const c = clean(current).split('.').map(Number);
  const l = clean(latest).split('.').map(Number);
  for (let i = 0; i < Math.max(c.length, l.length); i++) {
    const cv = c[i] || 0;
    const lv = l[i] || 0;
    if (lv > cv) return true;
    if (lv < cv) return false;
  }
  return false;
}

function getArch(): string {
  const arch = os.arch();
  switch (arch) {
    case 'x64': return 'amd64';
    case 'arm64': return 'arm64';
    case 'arm': return 'armhf';
    default: return arch;
  }
}

async function checkGitHubUpdate(): Promise<{ available: boolean; version?: string; releaseNotes?: string; downloadUrl?: string; fileSize?: number }> {
  try {
    const data = await httpsGet(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`);
    const release: GitHubRelease = JSON.parse(data);
    const latestVersion = release.tag_name.replace(/^v/, '');
    const isNewer = compareVersions(APP_VERSION, latestVersion);

    if (!isNewer) return { available: false };

    const arch = getArch();
    const debAsset = release.assets.find(
      (a) => a.name.endsWith('.deb') && a.name.includes(arch)
    ) || release.assets.find((a) => a.name.endsWith('.deb'));

    return {
      available: true,
      version: latestVersion,
      releaseNotes: release.body || release.name || '',
      downloadUrl: debAsset?.browser_download_url,
      fileSize: debAsset?.size,
    };
  } catch {
    return { available: false };
  }
}

// === IPC Handlers ===

ipcMain.handle('get-app-version', () => APP_VERSION);

ipcMain.handle('check-for-updates', async () => {
  return checkGitHubUpdate();
});

ipcMain.handle('download-and-install-update', async (_event, downloadUrl: string) => {
  const tmpDir = os.tmpdir();
  const debPath = path.join(tmpDir, 'deb-manager-update.deb');

  try {
    await downloadFile(downloadUrl, debPath, (percent) => {
      mainWindow?.webContents.send('update-progress', { percent });
    });

    mainWindow?.webContents.send('update-progress', { percent: 100 });

    const result = await new Promise<{ success: boolean; error?: string }>((resolve) => {
      exec(`pkexec dpkg -i '${debPath}'`, (err, _stdout, stderr) => {
        fs.unlink(debPath, () => { });
        if (err) {
          exec(`pkexec apt install -f -y`, () => { });
          resolve({ success: false, error: stderr || err.message });
        } else {
          resolve({ success: true });
        }
      });
    });

    if (result.success) {
      mainWindow?.webContents.send('update-installed');
      setTimeout(() => {
        app.relaunch();
        app.exit(0);
      }, 1500);
    }

    return result;
  } catch (err: unknown) {
    fs.unlink(debPath, () => { });
    return { success: false, error: (err as Error).message };
  }
});

ipcMain.handle('get-file-from-args', async () => {
  return handleFileArg();
});

ipcMain.handle('select-deb-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Select .deb Package',
    filters: [{ name: 'Debian Package', extensions: ['deb'] }],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

// === App Lifecycle ===

app.whenReady().then(() => {
  registerPackageHandlers();
  createWindow();

  // Auto-check for updates 3 seconds after launch
  setTimeout(() => {
    checkGitHubUpdate().then((result) => {
      if (result.available) {
        mainWindow?.webContents.send('update-available', result);
      }
    });
  }, 3000);
});

app.on('window-all-closed', () => {
  app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) createWindow();
});

app.on('open-file', (_event, filePath) => {
  if (filePath.endsWith('.deb') && mainWindow) {
    mainWindow.webContents.send('open-deb-file', filePath);
  }
});
