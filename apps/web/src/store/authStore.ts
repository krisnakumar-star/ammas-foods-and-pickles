
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type UserRole = "customer" | "admin";

interface Customer {
  name: string;
  email: string;
  phone?: string;
}

interface AuthState {
  customer: Customer | null;
  isAuthenticated: boolean;
  accessToken: string | null;
  role: UserRole | null;

  login: (
    customer: Customer,
    accessToken?: string,
    role?: UserRole
  ) => void;

  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      customer: null,
      isAuthenticated: false,
      accessToken: null,
      role: null,

      login: (customer, accessToken = undefined, role = "customer") =>
        set({
          customer,
          accessToken: accessToken ?? null,
          role,
          isAuthenticated: true,
        }),

      logout: () =>
        set({
          customer: null,
          isAuthenticated: false,
          accessToken: null,
          role: null,
        }),
    }),
    {
      name: "ammas-customer-session",
    }
  )
);
