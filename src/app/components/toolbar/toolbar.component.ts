import { Component, Output, EventEmitter, OnInit, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './toolbar.component.html',
  styleUrl: './toolbar.component.css',
})
export class ToolbarComponent implements OnInit {
  searchQuery = '';
  @Input() appVersion = '';

  @Output() search = new EventEmitter<string>();
  @Output() importDeb = new EventEmitter<void>();
  @Output() refresh = new EventEmitter<void>();
  @Output() checkUpdate = new EventEmitter<void>();

  ngOnInit(): void {}

  onSearch(): void {
    this.search.emit(this.searchQuery);
  }

  onImport(): void {
    this.importDeb.emit();
  }

  onRefresh(): void {
    this.refresh.emit();
  }

  onCheckUpdate(): void {
    this.checkUpdate.emit();
  }
}
