import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "../lib/api";
import type { Calendar, LeaderboardRow } from "../types";

interface LeagueContextValue {
  leaderboard: LeaderboardRow[];
  calendar: Calendar | null;
  serverOffsetMs: number;
  loading: boolean;
  refreshAll: () => Promise<void>;
}

const LeagueContext = createContext<LeagueContextValue | null>(null);

export function LeagueProvider({ children }: { children: ReactNode }) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [calendar, setCalendar] = useState<Calendar | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const rows = await api.leaderboard();
      setLeaderboard(rows);
    } catch {
      // Keep stale data on transient error
    }
  }, []);

  const fetchCalendar = useCallback(async () => {
    try {
      const cal = await api.calendar();
      setCalendar(cal);
      if (cal.now) {
        setServerOffsetMs(new Date(cal.now).getTime() - Date.now());
      }
    } catch {
      // Keep stale data on transient error
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchLeaderboard(), fetchCalendar()]);
    setLoading(false);
  }, [fetchLeaderboard, fetchCalendar]);

  useEffect(() => {
    refreshAll();
    const lbTimer = setInterval(fetchLeaderboard, 10_000);
    const calTimer = setInterval(fetchCalendar, 15_000);
    return () => {
      clearInterval(lbTimer);
      clearInterval(calTimer);
    };
  }, [refreshAll, fetchLeaderboard, fetchCalendar]);

  return (
    <LeagueContext.Provider
      value={{ leaderboard, calendar, serverOffsetMs, loading, refreshAll }}
    >
      {children}
    </LeagueContext.Provider>
  );
}

export function useLeague() {
  const ctx = useContext(LeagueContext);
  if (!ctx) throw new Error("useLeague deve essere usato dentro LeagueProvider");
  return ctx;
}
