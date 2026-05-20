import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { UserItem } from '../../models/auth.models';

@Component({
  selector: 'home-component',
  templateUrl: './index.component.html',
  styleUrls: ['./index.component.scss']
})
export class HomeComponent implements OnInit {
  users: UserItem[] = [];
  total = 0;
  page = 1;
  pageSize = 10;
  search = '';
  loading = false;
  errorMsg = '';
  searchDebounce: any;

  constructor(private auth: AuthService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.errorMsg = '';
    this.auth.getUsers(this.page, this.pageSize, this.search).subscribe({
      next: res => { this.users = res.data; this.total = res.total; this.loading = false; },
      error: err => { this.errorMsg = err?.error?.message || 'Failed to load users.'; this.loading = false; }
    });
  }

  onSearch(val: string) {
    clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => { this.search = val; this.page = 1; this.load(); }, 400);
  }

  onPage(p: number) { this.page = p; this.load(); }

  get totalPages() { return Math.ceil(this.total / this.pageSize); }
  get pages() { return Array.from({ length: this.totalPages }, (_, i) => i + 1); }
}
