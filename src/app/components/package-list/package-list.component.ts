import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PackageInfo } from '../../electron.d';

@Component({
  selector: 'app-package-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './package-list.component.html',
  styleUrl: './package-list.component.css',
})
export class PackageListComponent {
  @Input() packages: PackageInfo[] = [];
  @Input() loading = false;
  @Input() selectedPackage: PackageInfo | null = null;

  @Output() selectPackage = new EventEmitter<PackageInfo>();
  @Output() removePackage = new EventEmitter<PackageInfo>();
  @Output() updatePackage = new EventEmitter<PackageInfo>();

  onSelect(pkg: PackageInfo): void {
    this.selectPackage.emit(pkg);
  }

  onRemove(event: Event, pkg: PackageInfo): void {
    event.stopPropagation();
    this.removePackage.emit(pkg);
  }

  onUpdate(event: Event, pkg: PackageInfo): void {
    event.stopPropagation();
    this.updatePackage.emit(pkg);
  }

  trackByName(_index: number, pkg: PackageInfo): string {
    return pkg.name;
  }
}
