import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApiUrl } from "@/lib/query-client";
import { 
  UserRole, 
  Permission, 
  hasPermission, 
  hasAnyPermission,
  canCreateContent,
  isAuthenticatedRole,
  RoleDescriptions,
  Permissions
} from "@shared/permissions";

export interface User {
  id: string;
  username: string;
  displayName?: string;
  avatarUrl?: string;
  accountType: UserRole;
  selectedRegionId?: number;
  registeredRegionId?: number;
  registeredRegionName?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  register: (username: string, password: string, accountType?: UserRole, registeredRegionId?: number, registeredRegionName?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => void;
  can: (permission: Permission) => boolean;
  canAny: (permissions: Permission[]) => boolean;
  canCreate: () => boolean;
  roleDescription: string;
}

export { Permissions, type Permission, type UserRole };

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_KEY = "@quest_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const savedUser = await AsyncStorage.getItem(USER_KEY);
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch (error) {
      console.error("Error loading user:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/auth/login", baseUrl);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!response.ok) {
        return false;
      }
      const userData = await response.json();
      const userWithRegionName = await enrichUserWithRegionName(userData);
      setUser(userWithRegionName);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(userWithRegionName));
      return true;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const enrichUserWithRegionName = async (userData: any): Promise<User> => {
    if (userData.registeredRegionId) {
      try {
        const baseUrl = getApiUrl();
        const url = new URL("/api/regions", baseUrl);
        const regionsResponse = await fetch(url);
        if (regionsResponse.ok) {
          const regions = await regionsResponse.json();
          const region = regions.find((r: any) => r.id === userData.registeredRegionId);
          if (region) {
            return { ...userData, registeredRegionName: region.name };
          }
        }
      } catch {
        // Ignore error and return user without region name
      }
    }
    return userData;
  };

  const register = async (
    username: string,
    password: string,
    accountType: UserRole = "individual",
    registeredRegionId?: number,
    registeredRegionName?: string
  ): Promise<boolean> => {
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/auth/register", baseUrl);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, accountType, registeredRegionId }),
      });
      if (!response.ok) {
        const error = await response.json();
        console.error("Register error:", error);
        return false;
      }
      const userData = await response.json();
      const newUser: User = {
        ...userData,
        registeredRegionName,
      };
      setUser(newUser);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(newUser));
      return true;
    } catch (error) {
      console.error("Register error:", error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem(USER_KEY);
      setUser(null);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const updateUser = (updates: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      AsyncStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    }
  };

  const can = useCallback((permission: Permission): boolean => {
    if (!user) return hasPermission('guest', permission);
    return hasPermission(user.accountType, permission);
  }, [user]);

  const canAny = useCallback((permissions: Permission[]): boolean => {
    if (!user) return hasAnyPermission('guest', permissions);
    return hasAnyPermission(user.accountType, permissions);
  }, [user]);

  const canCreate = useCallback((): boolean => {
    if (!user) return canCreateContent('guest');
    return canCreateContent(user.accountType);
  }, [user]);

  const roleDescription = user 
    ? RoleDescriptions[user.accountType] 
    : RoleDescriptions.guest;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user && isAuthenticatedRole(user.accountType),
        login,
        register,
        logout,
        updateUser,
        can,
        canAny,
        canCreate,
        roleDescription,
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
