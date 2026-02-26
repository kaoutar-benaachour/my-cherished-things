import React, { createContext, useContext, useState, useCallback } from "react";
import { api, clearTokens } from "@/lib/api";

interface AuthContextType {
  isAuthenticated: boolean;
  user: { email: string } | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: null,
  login: async () => false,
  logout: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem("accessToken");
  });
  const [user, setUser] = useState<{ email: string } | null>(() => {
    const email = localStorage.getItem("userEmail");
    return email ? { email } : null;
  });

  const login = useCallback(async (email: string, password: string) => {
    try {
      const data = await api.login(email, password);
      setIsAuthenticated(true);
      setUser({ email: data.user.email });
      localStorage.setItem("userEmail", data.user.email);
      return true;
    } catch {
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
    clearTokens();
    localStorage.removeItem("userEmail");
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
