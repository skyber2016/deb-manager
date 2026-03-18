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

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
