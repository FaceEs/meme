export interface User {
  id: string;
  name: string;
  age: number;
  bio: string;
  telegramId?: string | null;
  createdAt?: Date;
}

export interface Meme {
  id: string;
  imageUrl: string;
  caption: string;
  likes: number;
  dislikes: number;
  createdAt?: Date;
}

export interface Reaction {
  id: string;
  userId: string;
  memeId: string;
  isLike: boolean;
  createdAt?: Date;
}

export interface Match {
  id: string;
  user1Id: string;
  user2Id: string;
  memeId: string;
  status: string;
  createdAt?: Date;
}

export interface ChatSession {
  id: string;
  matchId: string;
  startTime: Date;
  endTime?: Date | null;
  isActive: boolean;
}

export interface Message {
  id: string;
  chatSessionId: string;
  senderId: string;
  content: string;
  createdAt?: Date;
}
