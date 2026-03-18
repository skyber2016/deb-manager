import { Injectable, NgZone } from '@angular/core';
import { Observable, from, BehaviorSubject } from 'rxjs';
import { PackageInfo, CommandResult, DebFileInfo, UpdateCheckResult } from '../electron.d';

@Injectable({ providedIn: 'root' })
export class DebService {
  private api = window.electronAPI;
  private pendingFile$ = new BehaviorSubject<string | null>(null);

  constructor(private zone: NgZone) {
    this.api.onOpenDebFile((filePath: string) => {
      this.zone.run(() => this.pendingFile$.next(filePath));
    });
  }

  get fileOpened$(): Observable<string | null> {
    return this.pendingFile$.asObservable();
  }

  getAppVersion(): Observable<string> {
    return from(this.api.getAppVersion());
  }

  listPackages(): Observable<PackageInfo[]> {
    return from(this.api.listPackages());
  }

  installDeb(filePath: string): Observable<CommandResult> {
    return from(this.api.installDeb(filePath));
  }

  removePackage(packageName: string): Observable<CommandResult> {
    return from(this.api.removePackage(packageName));
  }

  updatePackage(filePath: string): Observable<CommandResult> {
    return from(this.api.updatePackage(filePath));
  }

  selectDebFile(): Observable<string | null> {
    return from(this.api.selectDebFile());
  }

  getFileFromArgs(): Observable<string | null> {
    return from(this.api.getFileFromArgs());
  }

  getDebFileInfo(filePath: string): Observable<DebFileInfo | null> {
    return from(this.api.getDebFileInfo(filePath));
  }

  checkForUpdates(): Observable<UpdateCheckResult> {
    return from(this.api.checkForUpdates());
  }

  downloadAndInstallUpdate(downloadUrl: string): Observable<CommandResult> {
    return from(this.api.downloadAndInstallUpdate(downloadUrl));
  }

  onUpdateAvailable(callback: (info: UpdateCheckResult) => void): void {
    this.api.onUpdateAvailable((info) => {
      this.zone.run(() => callback(info));
    });
  }

  onUpdateProgress(callback: (progress: { percent: number }) => void): void {
    this.api.onUpdateProgress((progress) => {
      this.zone.run(() => callback(progress));
    });
  }

  onUpdateInstalled(callback: () => void): void {
    this.api.onUpdateInstalled(() => {
      this.zone.run(() => callback());
    });
  }
}
