export interface RegisterRequest {
  username: string;
  password: string;
  fullName: string;
  email: string;
  gender: number;
  date_of_birth?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserItem {
  id: string;
  username: string;
  fullName: string;
  email: string;
  gender: number;
  date_of_birth: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface PagedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: UserItem;
}

export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  adminCount: number;
  newUsersToday: number;
  maleCount: number;
  femaleCount: number;
}

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  gender: number;
}

export interface UpdateProfileRequest {
  fullName: string;
  gender: number;
  date_of_birth?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
