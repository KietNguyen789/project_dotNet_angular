import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { CurrentUser } from '../../models/auth.models';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit {
  user: CurrentUser | null = null;
  isAdmin = false;
  menuOpen = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private toast: ToastService
  ) {}

  ngOnInit() {
    this.user = this.auth.getCurrentUser();
    this.isAdmin = this.auth.isAdmin();
  }

  logout() {
    this.auth.logout().subscribe();
    this.toast.info('Logged out.');
    this.router.navigate(['/login']);
  }

  get isLoggedIn() { return this.auth.isLoggedIn(); }
}
