import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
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

  // Modal
  showModal = false;
  createForm: FormGroup;
  creating = false;

  constructor(
    private auth: AuthService,
    private toast: ToastService,
    private fb: FormBuilder
  ) {}

  ngOnInit() {
    this.load();
    this.createForm = this.fb.group({
      fullName:     ['', [Validators.required, Validators.minLength(2)]],
      email:        ['', [Validators.required, Validators.email]],
      password:     ['', [Validators.required, Validators.minLength(6)]],
      gender:       [1],
      date_of_birth: ['']
    });
  }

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

  get f() { return this.createForm.controls; }

  openModal()  { this.showModal = true; this.createForm.reset({ gender: 1 }); }
  closeModal() { this.showModal = false; }

  submitCreate() {
    if (this.createForm.invalid) return;
    this.creating = true;
    const { fullName, email, password, gender, date_of_birth } = this.createForm.value;
    this.auth.register({ username: email, password, fullName, email, gender, date_of_birth }).subscribe({
      next: () => {
        this.creating = false;
        this.closeModal();
        this.toast.success('User created successfully!');
        this.load();
      },
      error: err => {
        this.creating = false;
        this.toast.error(err?.error?.message || 'Failed to create user.');
      }
    });
  }

  deleteUser(user: UserItem) {
    if (!confirm(`Delete "${user.fullName || user.email}"? This cannot be undone.`)) return;
    this.auth.deleteUser(user.id).subscribe({
      next: () => {
        this.users = this.users.filter(u => u.id !== user.id);
        this.total--;
        this.toast.success('User deleted.');
      },
      error: err => this.toast.error(err?.error?.message || 'Failed to delete user.')
    });
  }

  get currentUserId() { return this.auth.getCurrentUser()?.id ?? ''; }
}
