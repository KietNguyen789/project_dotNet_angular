import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { UserItem } from '../../models/auth.models';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  profile: UserItem | null = null;
  profileForm: FormGroup;
  passwordForm: FormGroup;
  loading = true;
  savingProfile = false;
  savingPassword = false;
  activeTab: 'info' | 'password' = 'info';

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private toast: ToastService
  ) {}

  ngOnInit() {
    this.profileForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      gender: [0],
      date_of_birth: ['']
    });

    this.passwordForm = this.fb.group({
      currentPassword: ['', [Validators.required, Validators.minLength(6)]],
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatch });

    this.auth.getProfile().subscribe({
      next: data => {
        this.profile = data;
        this.profileForm.patchValue({
          fullName: data.fullName,
          gender: data.gender,
          date_of_birth: data.date_of_birth ? data.date_of_birth.substring(0, 10) : ''
        });
        this.loading = false;
      },
      error: () => { this.loading = false; this.toast.error('Failed to load profile.'); }
    });
  }

  saveProfile() {
    if (this.profileForm.invalid) return;
    this.savingProfile = true;
    this.auth.updateProfile(this.profileForm.value).subscribe({
      next: () => { this.savingProfile = false; this.toast.success('Profile updated successfully!'); },
      error: err => { this.savingProfile = false; this.toast.error(err?.error?.message || 'Update failed.'); }
    });
  }

  savePassword() {
    if (this.passwordForm.invalid) return;
    this.savingPassword = true;
    const { currentPassword, newPassword } = this.passwordForm.value;
    this.auth.changePassword({ currentPassword, newPassword }).subscribe({
      next: () => {
        this.savingPassword = false;
        this.toast.success('Password changed!');
        this.passwordForm.reset();
      },
      error: err => { this.savingPassword = false; this.toast.error(err?.error?.message || 'Change failed.'); }
    });
  }

  private passwordMatch(g: FormGroup) {
    return g.get('newPassword')?.value === g.get('confirmPassword')?.value
      ? null : { mismatch: true };
  }

  get pf() { return this.profileForm.controls; }
  get pwf() { return this.passwordForm.controls; }
}
