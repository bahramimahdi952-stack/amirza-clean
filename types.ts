export interface Level {
  id: number;
  letters: string[];
  words: string[];
}

export interface GameState {
  currentLevelIndex: number;
  maxUnlockedLevel: number;
  foundWords: string[];
  currentGuess: string;
  coins: number;
  isCompleted: boolean;
  revealedHints: Record<string, number[]>;
  isVip?: boolean;
  allianceId?: string | null;
  allianceName?: string;
  username?: string;
  allianceRank?: 'leader' | 'member';
}

export interface Alliance {
  id: string;
  name: string;
  leader: string;
  leaderId: string;
  members: {
    id: string;
    name: string;
    rank: 'leader' | 'member';
    score: number;
    lastSeen: number;
  }[];
  createdAt: number;
  totalScore: number;
}

export interface ChatMessage {
  id: string;
  allianceId: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
  isMe?: boolean;  // این خط مهمه
}