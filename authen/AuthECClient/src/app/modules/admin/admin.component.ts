import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { UserItem } from '../../models/auth.models';

@Component({
  selector: 'app-admin',
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.scss']
})
export class AdminComponent implements OnInit {
  users: UserItem[] = [];
  total = 0;
  page = 1;
  pageSize = 10;
  search = '';
  loading = false;
  searchDebounce: any;

  constructor(private auth: AuthService, private toast: ToastService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.auth.getUsers(this.page, this.pageSize, this.search).subscribe({
      next: res => { this.users = res.data; this.total = res.total; this.loading = false; },
      error: () => { this.loading = false; this.toast.error('Failed to load users.'); }
    });
  }

  onSearch(val: string) {
    clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => { this.search = val; this.page = 1; this.load(); }, 400);
  }

  onPage(p: number) { this.page = p; this.load(); }

  get totalPages(): number { return Math.ceil(this.total / this.pageSize); }
  get pages(): number[] { return Array.from({ length: this.totalPages }, (_, i) => i + 1); }

  toggleRole(user: UserItem) {
    const newRole = user.role === 'Admin' ? 'User' : 'Admin';
    this.auth.updateRole(user.id, newRole).subscribe({
      next: () => { user.role = newRole; this.toast.success(`Role changed to ${newRole}.`); },
      error: err => this.toast.error(err?.error?.message || 'Failed to update role.')
    });
  }

  toggleBan(user: UserItem) {
    this.auth.toggleBan(user.id).subscribe({
      next: (res: any) => { user.isActive = res.isActive; this.toast.success(res.message); },
      error: () => this.toast.error('Failed to update status.')
    });
  }

  deleteUser(user: UserItem) {
    if (!confirm(`Delete user "${user.fullName || user.email}"?`)) return;
    this.auth.deleteUser(user.id).subscribe({
      next: () => { this.users = this.users.filter(u => u.id !== user.id); this.toast.success('User deleted.'); },
      error: () => this.toast.error('Failed to delete user.')
    });
  }

  currentUserId(): string {
    return this.auth.getCurrentUser()?.id ?? '';
  }
}
