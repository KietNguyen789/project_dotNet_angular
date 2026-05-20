import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  form: FormGroup;
  loading = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private toast: ToastService
  ) {
    this.form = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      gender: [1],
      date_of_birth: ['']
    });
  }

  get f() { return this.form.controls; }

  onSubmit() {
    if (this.form.invalid) return;
    this.loading = true;
    const { fullName, email, password, gender, date_of_birth } = this.form.value;
    this.auth.register({ username: email, password, fullName, email, gender, date_of_birth }).subscribe({
      next: () => {
        this.loading = false;
        this.toast.success('Registration successful! Please log in.');
        this.router.navigate(['/login']);
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.error?.message || 'Registration failed.');
      }
    });
  }
}
