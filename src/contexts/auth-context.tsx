"use client";

import { createContext, useContext, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { authService, type AuthUser, type AuthError } from "@/lib/services/auth";

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: AuthError | null;
  loginSso: (returnUrl?: string) => void;
  loginLocal: (credentials: Record<string, any>) => Promise<void>;
  register: (data: Record<string, any>) => Promise<void>;
  logout: () => Promise<void>;
  refetchUser: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();

  const {
    data: userData,
    error,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["auth", "user"],
    queryFn: () => authService.getCurrentUser(),
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const loginLocalMutation = useMutation({
    mutationFn: (credentials: Record<string, any>) => authService.login(credentials),
  });

  const registerMutation = useMutation({
    mutationFn: (data: Record<string, any>) => authService.register(data),
  });

  

  const user = authService.isAuthUser(userData) ? userData : null;
  const authError = authService.isAuthUser(userData) ? null : (authService.isAuthError(userData) ? userData : (authService.isAuthError(error) ? error : null));

  const loginSso = useCallback((returnUrl?: string) => {
    const url = authService.getLoginUrl(returnUrl);
    window.location.href = url;
  }, []);

  const loginLocal = useCallback(async (credentials: Record<string, any>) => {
    await loginLocalMutation.mutateAsync(credentials);
    await refetch();
  }, [loginLocalMutation, refetch]);

  const register = useCallback(async (data: Record<string, any>) => {
    await registerMutation.mutateAsync(data);
    await refetch();
  }, [registerMutation, refetch]);

  const logout = useCallback(async () => {
    queryClient.clear();
    queryClient.setQueryData(["auth", "user"], null);
    const redirectUrl = await authService.logout();
    window.location.href = redirectUrl;
  }, []);

  const refetchUser = useCallback(() => {
    refetch();
  }, [refetch]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user?.isAuthenticated,
        isLoading,
        error: authError,
        loginSso,
        loginLocal,
        register,
        logout,
        refetchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
