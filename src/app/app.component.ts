import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToolbarComponent } from './components/toolbar/toolbar.component';
import { PackageListComponent } from './components/package-list/package-list.component';
import { InstallPanelComponent } from './components/install-panel/install-panel.component';
import { ConfirmDialogComponent } from './components/confirm-dialog/confirm-dialog.component';
import { UpdateBannerComponent } from './components/update-banner/update-banner.component';
import { DebService } from './services/deb.service';
import { PackageInfo } from './electron.d';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    ToolbarComponent,
    PackageListComponent,
    InstallPanelComponent,
    ConfirmDialogComponent,
    UpdateBannerComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent implements OnInit {
  @ViewChild(InstallPanelComponent) installPanel!: InstallPanelComponent;
  @ViewChild(UpdateBannerComponent) updateBanner!: UpdateBannerComponent;

  packages: PackageInfo[] = [];
  filteredPackages: PackageInfo[] = [];
  selectedPackage: PackageInfo | null = null;
  loading = true;
  showInstallPanel = false;
  showConfirmDialog = false;
  confirmAction: (() => void) | null = null;
  confirmTitle = '';
  confirmMessage = '';
  confirmText = '';
  confirmType: 'danger' | 'info' = 'info';
  statusMessage = '';
  packageCount = 0;
  appVersion = '';

  constructor(private debService: DebService) {}

  ngOnInit(): void {
    this.loadVersion();
    this.loadPackages();
    this.checkFileArgs();
    this.listenForFileOpen();
  }

  private loadVersion(): void {
    this.debService.getAppVersion().subscribe({
      next: (version) => (this.appVersion = version),
      error: () => (this.appVersion = '1.0.0'),
    });
  }

  onCheckUpdate(): void {
    this.updateBanner.checkNow();
  }

  loadPackages(): void {
    this.loading = true;
    this.debService.listPackages().subscribe({
      next: (packages) => {
        this.packages = packages;
        this.filteredPackages = packages;
        this.packageCount = packages.length;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.statusMessage = 'Failed to load packages';
      },
    });
  }

  onSearch(query: string): void {
    const q = query.toLowerCase().trim();
    if (!q) {
      this.filteredPackages = this.packages;
      return;
    }
    this.filteredPackages = this.packages.filter(
      (pkg) => pkg.name.toLowerCase().includes(q) || pkg.description.toLowerCase().includes(q)
    );
  }

  onImport(): void {
    this.showInstallPanel = true;
  }

  onRefresh(): void {
    this.selectedPackage = null;
    this.loadPackages();
  }

  onSelectPackage(pkg: PackageInfo): void {
    this.selectedPackage = this.selectedPackage?.name === pkg.name ? null : pkg;
  }

  onRemovePackage(pkg: PackageInfo): void {
    this.confirmTitle = 'Remove Package';
    this.confirmMessage = `Are you sure you want to remove "${pkg.name}"? This action cannot be undone.`;
    this.confirmText = 'Remove';
    this.confirmType = 'danger';
    this.confirmAction = () => this.executeRemove(pkg);
    this.showConfirmDialog = true;
  }

  onUpdatePackage(pkg: PackageInfo): void {
    this.debService.selectDebFile().subscribe((filePath) => {
      if (!filePath) return;
      this.confirmTitle = 'Update Package';
      this.confirmMessage = `Update "${pkg.name}" with the selected .deb file?`;
      this.confirmText = 'Update';
      this.confirmType = 'info';
      this.confirmAction = () => this.executeUpdate(filePath);
      this.showConfirmDialog = true;
    });
  }

  onConfirm(): void {
    this.showConfirmDialog = false;
    this.confirmAction?.();
  }

  onCancel(): void {
    this.showConfirmDialog = false;
    this.confirmAction = null;
  }

  onInstalled(): void {
    this.loadPackages();
  }

  closeInstallPanel(): void {
    this.showInstallPanel = false;
  }

  private executeRemove(pkg: PackageInfo): void {
    this.statusMessage = `Removing ${pkg.name}...`;
    this.debService.removePackage(pkg.name).subscribe({
      next: (result) => {
        if (result.success) {
          this.statusMessage = `${pkg.name} removed successfully.`;
          this.selectedPackage = null;
          this.loadPackages();
        } else {
          this.statusMessage = `Failed to remove ${pkg.name}: ${result.error || 'Unknown error'}`;
        }
        setTimeout(() => (this.statusMessage = ''), 5000);
      },
      error: () => {
        this.statusMessage = `Failed to remove ${pkg.name}`;
        setTimeout(() => (this.statusMessage = ''), 5000);
      },
    });
  }

  private executeUpdate(filePath: string): void {
    this.statusMessage = 'Updating package...';
    this.debService.updatePackage(filePath).subscribe({
      next: (result) => {
        if (result.success) {
          this.statusMessage = 'Package updated successfully.';
          this.loadPackages();
        } else {
          this.statusMessage = `Update failed: ${result.error || 'Unknown error'}`;
        }
        setTimeout(() => (this.statusMessage = ''), 5000);
      },
      error: () => {
        this.statusMessage = 'Update failed';
        setTimeout(() => (this.statusMessage = ''), 5000);
      },
    });
  }

  private checkFileArgs(): void {
    this.debService.getFileFromArgs().subscribe((filePath) => {
      if (filePath) {
        this.showInstallPanel = true;
        setTimeout(() => {
          this.installPanel?.loadFromPath(filePath);
        }, 100);
      }
    });
  }

  private listenForFileOpen(): void {
    this.debService.fileOpened$.subscribe((filePath) => {
      if (filePath) {
        this.showInstallPanel = true;
        setTimeout(() => {
          this.installPanel?.loadFromPath(filePath);
        }, 100);
      }
    });
  }
}
