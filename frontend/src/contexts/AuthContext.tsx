import React, { createContext, useContext, useState, useCallback } from "react";
import { api, clearTokens } from "@/lib/api";

interface AuthContextType {
  isAuthenticated: boolean;
  isDemo: boolean;
  user: { email: string } | null;
  /** Resolves to null on success, or to an error message to show. */
  login: (email: string, password: string) => Promise<string | null>;
  /** Creates an account and signs in. Resolves like login. */
  register: (email: string, password: string) => Promise<string | null>;
  logout: () => void;
  enterDemo: () => void;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  isDemo: false,
  user: null,
  login: async () => "Not available",
  register: async () => "Not available",
  logout: () => {},
  enterDemo: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem("accessToken");
  });
  const [isDemo, setIsDemo] = useState(() => localStorage.getItem("inventoryDemoMode") === "true");
  const [user, setUser] = useState<{ email: string } | null>(() => {
    const email = localStorage.getItem("userEmail");
    return email ? { email } : null;
  });

  const startSession = useCallback((email: string) => {
    setIsAuthenticated(true);
    setIsDemo(false);
    localStorage.removeItem("inventoryDemoMode");
    setUser({ email });
    localStorage.setItem("userEmail", email);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        const data = await api.login(email, password);
        startSession(data.user.email);
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : "Could not sign in";
      }
    },
    [startSession]
  );

  const register = useCallback(
    async (email: string, password: string) => {
      try {
        const data = await api.register(email, password);
        startSession(data.user.email);
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : "Could not create the account";
      }
    },
    [startSession]
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
    clearTokens();
    localStorage.removeItem("userEmail");
    setIsDemo(false);
    localStorage.removeItem("inventoryDemoMode");
  }, []);

  const enterDemo = useCallback(() => {
    clearTokens();
    localStorage.removeItem("userEmail");
    localStorage.setItem("inventoryDemoMode", "true");
    setIsAuthenticated(false);
    setUser(null);
    setIsDemo(true);
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, isDemo, user, login, register, logout, enterDemo }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
