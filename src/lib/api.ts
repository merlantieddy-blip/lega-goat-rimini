import type {
  Calendar,
  DeckArchiveResponse,
  DeckListEntry,
  Duel,
  LeaderboardRow,
  Player,
  User,
} from "../types";

const TOKEN_KEY = "lgr_auth_token";
const ADMIN_PIN_KEY = "lgr_admin_pin";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getStoredAdminPin(): string | null {
  return sessionStorage.getItem(ADMIN_PIN_KEY);
}

export function setStoredAdminPin(pin: string | null) {
  if (pin) {
    sessionStorage.setItem(ADMIN_PIN_KEY, pin);
  } else {
    sessionStorage.removeItem(ADMIN_PIN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = getStoredToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    const message =
      (typeof data === "object" && data && "error" in data
        ? String((data as { error: string }).error)
        : null) || `Errore HTTP ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  // Auth
  register(email: string, password: string) {
    return request<{ token: string; user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  login(email: string, password: string) {
    return request<{ token: string; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  me() {
    return request<{ user: User; player: Player | null }>("/api/auth/me");
  },

  // Public
  leaderboard() {
    return request<LeaderboardRow[]>("/api/leaderboard");
  },
  calendar() {
    return request<Calendar>("/api/calendar");
  },
  players() {
    return request<Player[]>("/api/players");
  },

  // Player
  saveProfile(nickname: string, decks: string[]) {
    return request<Player>("/api/me/player", {
      method: "PUT",
      body: JSON.stringify({ nickname, decks }),
    });
  },
  reportDuel(duelId: string, winner_id: string) {
    return request<Duel>(`/api/duels/${duelId}/report`, {
      method: "POST",
      body: JSON.stringify({ winner_id }),
    });
  },
  saveDeckListPhoto(deck_index: 0 | 1, image_data: string | null) {
    return request<{ deck_lists: DeckListEntry[] }>("/api/me/deck-lists", {
      method: "PUT",
      body: JSON.stringify({ deck_index, image_data }),
    });
  },
  deckArchive(adminPin?: string | null) {
    const headers: Record<string, string> = {};
    if (adminPin) {
      headers["X-Admin-Pin"] = adminPin;
    }
    return request<DeckArchiveResponse>("/api/deck-archive", { headers });
  },

  // Admin
  adminVerify(pin: string) {
    return request<{ message: string }>("/api/admin/verify", {
      method: "POST",
      headers: { "X-Admin-Pin": pin },
    });
  },
  adminGenerateCalendar(pin: string, reset: boolean) {
    return request<Calendar>("/api/admin/calendar", {
      method: "POST",
      headers: { "X-Admin-Pin": pin },
      body: JSON.stringify({ reset }),
    });
  },
  adminClearCalendar(pin: string) {
    return request<{ message: string }>("/api/admin/calendar", {
      method: "DELETE",
      headers: { "X-Admin-Pin": pin },
    });
  },
  adminDecideDuel(
    pin: string,
    duelId: string,
    outcome: "player1" | "player2" | "double_loss" | "reset"
  ) {
    return request<Duel>(`/api/admin/duels/${duelId}/decide`, {
      method: "POST",
      headers: { "X-Admin-Pin": pin },
      body: JSON.stringify({ outcome }),
    });
  },
  adminDeletePlayer(pin: string, playerId: string) {
    return request<{ message: string }>(`/api/admin/players/${playerId}`, {
      method: "DELETE",
      headers: { "X-Admin-Pin": pin },
    });
  },
};
