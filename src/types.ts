export interface User {
  id: string;
  email: string;
}

export interface Player {
  id: string;
  nickname: string;
  decks: string[];
  created_at: string;
}

export interface LeaderboardRow {
  rank: number;
  player_id: string;
  nickname: string;
  decks: string[];
  played: number;
  wins: number;
  losses: number;
  points: number;
}

export type DuelStatus = "pending" | "expired" | "completed" | "forfeit";

export interface Duel {
  id: string;
  round: number;
  player1_id: string;
  player1_nickname: string;
  player2_id: string;
  player2_nickname: string;
  status: DuelStatus;
  winner_id: string | null;
  double_loss: boolean;
  starts_at: string;
  deadline: string;
  completed_at: string | null;
  reported_by_nickname: string | null;
}

export interface Round {
  number: number;
  starts_at: string;
  deadline: string;
  duels: Duel[];
}

export interface Calendar {
  generated: boolean;
  generated_at: string | null;
  now: string;
  min_players: number;
  player_count: number;
  current_round: number;
  rounds: Round[];
}

export interface DeckListEntry {
  deck_name: string;
  image_data: string | null;
  uploaded_at: string | null;
}

export interface DeckArchivePlayerEntry {
  player_id: string;
  nickname: string;
  decks: string[];
  unlocked: boolean;
  deck_lists: DeckListEntry[];
}

export type DeckArchiveResponse =
  | {
      role: "admin";
      entries: DeckArchivePlayerEntry[];
    }
  | {
      role: "player";
      registered: boolean;
      my_nickname?: string;
      my_decks: DeckListEntry[];
      opponents: DeckArchivePlayerEntry[];
    };
