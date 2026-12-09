import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { bindAccessTokenGetter } from '../services/apiClient';
import { railwayApi } from '../services/railwayApi';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<void>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => {
      bindAccessTokenGetter(() => get().accessToken);

      return {
        user: null,
        accessToken: null,
        isLoading: false,
        error: null,
        login: async (email, password) => {
          set({ isLoading: true, error: null });
          try {
            const res = await railwayApi.login(email, password);
            set({ user: res.user, accessToken: res.accessToken, isLoading: false });
          } catch (err) {
            set({
              error: err instanceof Error ? err.message : 'Login failed',
              isLoading: false,
            });
          }
        },
        register: async (payload) => {
          set({ isLoading: true, error: null });
          try {
            const res = await railwayApi.register(payload);
            set({ user: res.user, accessToken: res.accessToken, isLoading: false });
          } catch (err) {
            set({
              error: err instanceof Error ? err.message : 'Registration failed',
              isLoading: false,
            });
          }
        },
        logout: () => set({ user: null, accessToken: null, error: null }),
      };
    },
    {
      name: 'railverse-auth-session',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ user: s.user, accessToken: s.accessToken }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          bindAccessTokenGetter(() => useAuthStore.getState().accessToken);
        }
      },
    }
  )
);
