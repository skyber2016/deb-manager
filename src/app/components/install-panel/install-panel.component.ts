import { Component, Output, EventEmitter, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DebFileInfo } from '../../electron.d';
import { DebService } from '../../services/deb.service';

@Component({
  selector: 'app-install-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './install-panel.component.html',
  styleUrl: './install-panel.component.css',
})
export class InstallPanelComponent {
  isDragOver = false;
  selectedFile: string | null = null;
  fileInfo: DebFileInfo | null = null;
  installing = false;
  result: { success: boolean; message: string } | null = null;

  @Output() installed = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  constructor(private debService: DebService) {}

  @HostListener('dragover', ['$event'])
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = true;
  }

  @HostListener('dragleave', ['$event'])
  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  @HostListener('drop', ['$event'])
  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;

    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.name.endsWith('.deb')) {
        this.loadFileInfo((file as any).path || file.name);
      }
    }
  }

  selectFile(): void {
    this.debService.selectDebFile().subscribe((filePath) => {
      if (filePath) this.loadFileInfo(filePath);
    });
  }

  loadFileInfo(filePath: string): void {
    this.selectedFile = filePath;
    this.result = null;
    this.debService.getDebFileInfo(filePath).subscribe((info) => {
      this.fileInfo = info;
    });
  }

  loadFromPath(filePath: string): void {
    this.loadFileInfo(filePath);
  }

  install(): void {
    if (!this.selectedFile) return;
    this.installing = true;
    this.result = null;

    this.debService.installDeb(this.selectedFile).subscribe({
      next: (res) => {
        this.installing = false;
        this.result = {
          success: res.success,
          message: res.success ? 'Package installed successfully!' : (res.error || 'Installation failed'),
        };
        if (res.success) this.installed.emit();
      },
      error: (err) => {
        this.installing = false;
        this.result = { success: false, message: err.message || 'Installation failed' };
      },
    });
  }

  reset(): void {
    this.selectedFile = null;
    this.fileInfo = null;
    this.result = null;
    this.installing = false;
  }

  getFileName(): string {
    if (!this.selectedFile) return '';
    return this.selectedFile.split('/').pop() || this.selectedFile;
  }
}
