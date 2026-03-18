import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DebService } from '../../services/deb.service';
import { UpdateCheckResult } from '../../electron.d';

@Component({
  selector: 'app-update-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (visible) {
      <div class="update-banner" [class.success]="installed" [class.error]="error">
        <div class="update-info">
          @if (installed) {
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            <span>Update installed! Restarting...</span>
          } @else if (error) {
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
            <span>Update failed: {{ error }}</span>
          } @else if (downloading) {
            <div class="mini-spinner"></div>
            <span>Downloading v{{ version }}... {{ percent }}%</span>
            <div class="progress-bar">
              <div class="progress-fill" [style.width.%]="percent"></div>
            </div>
          } @else if (checking) {
            <div class="mini-spinner"></div>
            <span>Checking for updates...</span>
          } @else if (noUpdate) {
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            <span>You're on the latest version!</span>
          } @else {
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <span>New version <strong>v{{ version }}</strong> available!</span>
          }
        </div>
        <div class="update-actions">
          @if (!downloading && !installed && !checking && !noUpdate && !error) {
            <button class="banner-btn primary" (click)="downloadAndInstall()" id="btn-download-update">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Update Now
            </button>
          }
          @if (!installed) {
            <button class="banner-btn ghost" (click)="dismiss()">Dismiss</button>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .update-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 20px;
      background: rgba(20, 184, 166, 0.08);
      border-bottom: 1px solid rgba(20, 184, 166, 0.2);
      animation: slideDown 0.3s ease-out;
      gap: 16px;
    }

    .update-banner.success {
      background: rgba(34, 197, 94, 0.08);
      border-color: rgba(34, 197, 94, 0.2);
    }

    .update-banner.error {
      background: rgba(239, 68, 68, 0.08);
      border-color: rgba(239, 68, 68, 0.2);
    }

    .update-banner.error .update-info {
      color: var(--danger);
    }

    .update-banner.success .update-info {
      color: var(--success);
    }

    @keyframes slideDown {
      from { opacity: 0; transform: translateY(-100%); }
      to { opacity: 1; transform: translateY(0); }
    }

    .update-info {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--accent-light);
      font-size: 0.85rem;
      flex: 1;
    }

    .progress-bar {
      flex: 1;
      max-width: 200px;
      height: 4px;
      background: rgba(20, 184, 166, 0.15);
      border-radius: 2px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      background: var(--accent);
      border-radius: 2px;
      transition: width 0.3s ease;
    }

    .update-actions {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }

    .banner-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 14px;
      border-radius: 6px;
      font-size: 0.8rem;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
      border: none;
      transition: all 0.2s;
    }

    .banner-btn.primary {
      background: var(--accent);
      color: var(--bg-primary);
    }

    .banner-btn.primary:hover {
      background: var(--accent-light);
    }

    .banner-btn.ghost {
      background: transparent;
      color: var(--text-muted);
    }

    .banner-btn.ghost:hover {
      color: var(--text-secondary);
    }

    .mini-spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(20, 184, 166, 0.3);
      border-top-color: var(--accent-light);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      flex-shrink: 0;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `],
})
export class UpdateBannerComponent {
  visible = false;
  downloading = false;
  installed = false;
  checking = false;
  noUpdate = false;
  error = '';
  version = '';
  percent = 0;
  downloadUrl = '';

  constructor(private debService: DebService) {
    this.debService.onUpdateAvailable((info) => {
      this.showUpdateAvailable(info);
    });

    this.debService.onUpdateProgress((progress) => {
      this.percent = progress.percent;
    });

    this.debService.onUpdateInstalled(() => {
      this.downloading = false;
      this.installed = true;
    });
  }

  checkNow(): void {
    this.reset();
    this.visible = true;
    this.checking = true;

    this.debService.checkForUpdates().subscribe({
      next: (result) => {
        this.checking = false;
        if (result.available) {
          this.showUpdateAvailable(result);
        } else {
          this.noUpdate = true;
          setTimeout(() => this.dismiss(), 4000);
        }
      },
      error: () => {
        this.checking = false;
        this.error = 'Failed to check for updates';
        setTimeout(() => this.dismiss(), 4000);
      },
    });
  }

  showUpdateAvailable(info: UpdateCheckResult): void {
    this.reset();
    this.visible = true;
    this.version = info.version || '';
    this.downloadUrl = info.downloadUrl || '';
  }

  downloadAndInstall(): void {
    if (!this.downloadUrl) {
      this.error = 'No download URL available for your architecture';
      return;
    }
    this.downloading = true;
    this.percent = 0;
    this.error = '';

    this.debService.downloadAndInstallUpdate(this.downloadUrl).subscribe({
      next: (result) => {
        if (!result.success) {
          this.downloading = false;
          this.error = result.error || 'Installation failed';
        }
      },
      error: (err) => {
        this.downloading = false;
        this.error = err.message || 'Download failed';
      },
    });
  }

  dismiss(): void {
    this.visible = false;
    this.reset();
  }

  private reset(): void {
    this.downloading = false;
    this.installed = false;
    this.checking = false;
    this.noUpdate = false;
    this.error = '';
    this.percent = 0;
  }
}
