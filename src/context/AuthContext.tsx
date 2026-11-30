import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, getStoredToken, setStoredToken } from "../lib/api";
import type { Player, User } from "../types";

interface AuthContextValue {
  user: User | null;
  player: Player | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  setPlayer: (player: Player | null) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [player, setPlayer] = useState<Player | null>(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const refreshMe = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setPlayer(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api.me();
      setUser(data.user);
      setPlayer(data.player);
    } catch {
      setStoredToken(null);
      setUser(null);
      setPlayer(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.login(email, password);
      setStoredToken(res.token);
      setUser(res.user);
      await refreshMe();
    },
    [refreshMe]
  );

  const register = useCallback(
    async (email: string, password: string) => {
      const res = await api.register(email, password);
      setStoredToken(res.token);
      setUser(res.user);
      await refreshMe();
    },
    [refreshMe]
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setPlayer(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, player, loading, login, register, logout, refreshMe, setPlayer }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve essere usato dentro AuthProvider");
  return ctx;
}
