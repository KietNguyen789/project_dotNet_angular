import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import {
  LoginRequest, RegisterRequest, AuthResponse, UserItem,
  PagedResult, DashboardStats, CurrentUser, UpdateProfileRequest, ChangePasswordRequest
} from '../models/auth.models';
import { AuthUtils } from './auth.utils';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private base = 'sys_user.ctr';

  constructor(private http: HttpClient) {}

  // ── Tokens ────────────────────────────────────────────────────────────────

  get accessToken(): string { return localStorage.getItem('accessToken') ?? ''; }
  set accessToken(t: string) { localStorage.setItem('accessToken', t); }

  get refreshToken(): string { return localStorage.getItem('refreshToken') ?? ''; }
  set refreshToken(t: string) { localStorage.setItem('refreshToken', t); }

  clearTokens(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  // ── Auth state ────────────────────────────────────────────────────────────

  isLoggedIn(): boolean {
    return !!this.accessToken && !AuthUtils.isTokenExpired(this.accessToken);
  }

  isAdmin(): boolean {
    return this.isLoggedIn() && AuthUtils.isAdmin(this.accessToken);
  }

  getCurrentUser(): CurrentUser | null {
    if (!this.isLoggedIn()) return null;
    return AuthUtils.getCurrentUser(this.accessToken);
  }

  // ── Auth endpoints ────────────────────────────────────────────────────────

  register(payload: RegisterRequest): Observable<any> {
    return this.http.post(`${this.base}/sign_up`, payload);
  }

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/Authenticate`, payload).pipe(
      tap(res => {
        this.accessToken = res.accessToken;
        this.refreshToken = res.refreshToken;
      })
    );
  }

  logout(): Observable<any> {
    const body = { refreshToken: this.refreshToken };
    this.clearTokens();
    return this.http.post(`${this.base}/logout`, body);
  }

  refreshAccessToken(): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/refresh_token`, {
      refreshToken: this.refreshToken
    }).pipe(
      tap(res => {
        this.accessToken = res.accessToken;
        this.refreshToken = res.refreshToken;
      })
    );
  }

  // ── Profile ───────────────────────────────────────────────────────────────

  getProfile(): Observable<UserItem> {
    return this.http.get<UserItem>(`${this.base}/Profile`);
  }

  updateProfile(payload: UpdateProfileRequest): Observable<any> {
    return this.http.put(`${this.base}/update_profile`, payload);
  }

  changePassword(payload: ChangePasswordRequest): Observable<any> {
    return this.http.put(`${this.base}/change_password`, payload);
  }

  // ── Users ─────────────────────────────────────────────────────────────────

  getUsers(page = 1, pageSize = 10, search = ''): Observable<PagedResult<UserItem>> {
    let url = `${this.base}/getListUse?page=${page}&pageSize=${pageSize}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    return this.http.get<PagedResult<UserItem>>(url);
  }

  getDashboard(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.base}/dashboard`);
  }

  // ── Admin ─────────────────────────────────────────────────────────────────

  updateRole(id: string, role: string): Observable<any> {
    return this.http.put(`${this.base}/update_role?id=${id}`, { role });
  }

  toggleBan(id: string): Observable<any> {
    return this.http.put(`${this.base}/toggle_ban?id=${id}`, {});
  }

  deleteUser(id: string): Observable<any> {
    return this.http.delete(`${this.base}/delete_user?id=${id}`);
  }
}
