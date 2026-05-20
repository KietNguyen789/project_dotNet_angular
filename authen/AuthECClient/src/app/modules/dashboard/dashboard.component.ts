import { Component, OnInit } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { DashboardStats } from '../../models/auth.models';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  stats: DashboardStats | null = null;
  loading = true;
  error = '';

  constructor(private auth: AuthService) {}

  ngOnInit() {
    this.auth.getDashboard().subscribe({
      next: data => { this.stats = data; this.loading = false; },
      error: () => { this.error = 'Failed to load stats.'; this.loading = false; }
    });
  }

  get malePercent(): number {
    if (!this.stats || !this.stats.totalUsers) return 0;
    return Math.round((this.stats.maleCount / this.stats.totalUsers) * 100);
  }

  get femalePercent(): number {
    if (!this.stats || !this.stats.totalUsers) return 0;
    return Math.round((this.stats.femaleCount / this.stats.totalUsers) * 100);
  }
}
