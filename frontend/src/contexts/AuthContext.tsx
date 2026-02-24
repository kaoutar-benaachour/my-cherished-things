import React, { createContext, useContext, useState, useCallback } from "react";

interface AuthContextType {
  isAuthenticated: boolean;
  user: { email: string } | null;
  login: (email: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: null,
  login: () => false,
  logout: () => {},
});

// Mock credentials
const MOCK_USER = { email: "admin@inventory.app" };
const MOCK_PASSWORD = "admin123";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem("auth-session") === "true";
  });
  const [user, setUser] = useState<{ email: string } | null>(() => {
    return localStorage.getItem("auth-session") === "true" ? MOCK_USER : null;
  });

  const login = useCallback((email: string, password: string) => {
    if (email === MOCK_USER.email && password === MOCK_PASSWORD) {
      setIsAuthenticated(true);
      setUser({ email });
      localStorage.setItem("auth-session", "true");
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    setUser(null);
    localStorage.removeItem("auth-session");
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
