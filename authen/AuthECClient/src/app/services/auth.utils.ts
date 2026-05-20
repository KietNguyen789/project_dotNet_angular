import { CurrentUser } from '../models/auth.models';

export class AuthUtils {
  static decode_token(token: string): any {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Invalid JWT');
    return this.decode_base64_url(parts[1]);
  }

  static decode_base64_url(base64Url: string): any {
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '==='.slice((base64.length + 3) % 4);
    const jsonStr = decodeURIComponent(
      atob(padded).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
    );
    return JSON.parse(jsonStr);
  }

  static isTokenExpired(token: string): boolean {
    try {
      const payload = this.decode_token(token);
      if (!payload.exp) return true;
      return new Date(payload.exp * 1000) < new Date();
    } catch {
      return true;
    }
  }

  static getCurrentUser(token: string): CurrentUser | null {
    try {
      const p = this.decode_token(token);
      return {
        id: p['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ?? '',
        email: p['email'] ?? '',
        fullName: p['fullName'] ?? '',
        role: p['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ?? 'User',
        gender: Number(p['gender'] ?? 0),
      };
    } catch {
      return null;
    }
  }

  static isAdmin(token: string): boolean {
    try {
      const p = this.decode_token(token);
      return p['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] === 'Admin';
    } catch {
      return false;
    }
  }
}
