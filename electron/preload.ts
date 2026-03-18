import { contextBridge, ipcRenderer } from 'electron';

export interface ElectronAPI {
  getAppVersion: () => Promise<string>;
  listPackages: () => Promise<PackageInfo[]>;
  installDeb: (filePath: string) => Promise<CommandResult>;
  removePackage: (packageName: string) => Promise<CommandResult>;
  updatePackage: (filePath: string) => Promise<CommandResult>;
  selectDebFile: () => Promise<string | null>;
  getFileFromArgs: () => Promise<string | null>;
  getDebFileInfo: (filePath: string) => Promise<DebFileInfo | null>;
  checkForUpdates: () => Promise<UpdateCheckResult>;
  downloadAndInstallUpdate: (downloadUrl: string) => Promise<CommandResult>;
  onOpenDebFile: (callback: (filePath: string) => void) => void;
  onUpdateAvailable: (callback: (info: UpdateCheckResult) => void) => void;
  onUpdateProgress: (callback: (progress: { percent: number }) => void) => void;
  onUpdateInstalled: (callback: () => void) => void;
}

export interface PackageInfo {
  name: string;
  version: string;
  status: string;
  description: string;
  size: string;
}

export interface DebFileInfo {
  package: string;
  version: string;
  architecture: string;
  description: string;
  size: string;
}

export interface CommandResult {
  success: boolean;
  output?: string;
  error?: string;
}

export interface UpdateCheckResult {
  available: boolean;
  version?: string;
  releaseNotes?: string;
  downloadUrl?: string;
  fileSize?: number;
}

contextBridge.exposeInMainWorld('electronAPI', {
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  listPackages: () => ipcRenderer.invoke('list-packages'),
  installDeb: (filePath: string) => ipcRenderer.invoke('install-deb', filePath),
  removePackage: (packageName: string) => ipcRenderer.invoke('remove-package', packageName),
  updatePackage: (filePath: string) => ipcRenderer.invoke('update-package', filePath),
  selectDebFile: () => ipcRenderer.invoke('select-deb-file'),
  getFileFromArgs: () => ipcRenderer.invoke('get-file-from-args'),
  getDebFileInfo: (filePath: string) => ipcRenderer.invoke('get-deb-file-info', filePath),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  downloadAndInstallUpdate: (downloadUrl: string) => ipcRenderer.invoke('download-and-install-update', downloadUrl),
  onOpenDebFile: (callback: (filePath: string) => void) => {
    ipcRenderer.on('open-deb-file', (_event, filePath) => callback(filePath));
  },
  onUpdateAvailable: (callback: (info: UpdateCheckResult) => void) => {
    ipcRenderer.on('update-available', (_event, info) => callback(info));
  },
  onUpdateProgress: (callback: (progress: { percent: number }) => void) => {
    ipcRenderer.on('update-progress', (_event, progress) => callback(progress));
  },
  onUpdateInstalled: (callback: () => void) => {
    ipcRenderer.on('update-installed', () => callback());
  },
} satisfies ElectronAPI);
