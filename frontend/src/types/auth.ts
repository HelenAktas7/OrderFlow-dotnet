export type UserRole = "Customer" | "Admin";

export type AuthUser = {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
};

export type AuthResponse = AuthUser & {
  accessToken: string;
};

export type MeResponse = {
  userId: string;
  email: string;
  role: UserRole;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  email: string;
  fullName: string;
  password: string;
};