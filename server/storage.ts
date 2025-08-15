import { type User, type InsertUser, type Meme, type InsertMeme, type Reaction, type InsertReaction, type Match, type InsertMatch, type ChatSession, type Message, type InsertMessage } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  createUser(user: InsertUser): Promise<User>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByTelegramId(telegramId: string): Promise<User | undefined>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  
  // Memes
  createMeme(meme: InsertMeme): Promise<Meme>;
  getAllMemes(): Promise<Meme[]>;
  getMemeById(id: string): Promise<Meme | undefined>;
  getRandomMeme(excludeIds?: string[]): Promise<Meme | undefined>;
  updateMemeStats(id: string, isLike: boolean): Promise<void>;
  
  // Reactions
  createReaction(reaction: InsertReaction): Promise<Reaction>;
  getUserReactions(userId: string): Promise<Reaction[]>;
  getUserReactionForMeme(userId: string, memeId: string): Promise<Reaction | undefined>;
  
  // Matches
  createMatch(match: InsertMatch): Promise<Match>;
  getUserMatches(userId: string): Promise<Match[]>;
  getMatchById(id: string): Promise<Match | undefined>;
  updateMatchStatus(id: string, status: string): Promise<void>;
  findPotentialMatch(userId: string, memeId: string, isLike: boolean): Promise<User | undefined>;
  
  // Chat Sessions
  createChatSession(matchId: string): Promise<ChatSession>;
  getChatSession(matchId: string): Promise<ChatSession | undefined>;
  endChatSession(id: string): Promise<void>;
  getActiveChatSessions(): Promise<ChatSession[]>;
  
  // Messages
  createMessage(message: InsertMessage): Promise<Message>;
  getChatMessages(chatSessionId: string): Promise<Message[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private memes: Map<string, Meme> = new Map();
  private reactions: Map<string, Reaction> = new Map();
  private matches: Map<string, Match> = new Map();
  private chatSessions: Map<string, ChatSession> = new Map();
  private messages: Map<string, Message> = new Map();

  constructor() {
    this.initializeTestData();
  }

  private initializeTestData() {
    // Create test memes
    const testMemes = [
      {
        imageUrl: "https://images.unsplash.com/photo-1611605698323-b1e99cfd37ea?w=800&h=800&fit=crop",
        caption: "When you're trying to be productive but Netflix exists"
      },
      {
        imageUrl: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800&h=800&fit=crop",
        caption: "Me trying to explain my code to rubber duck"
      },
      {
        imageUrl: "https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=800&h=800&fit=crop",
        caption: "When someone says they don't like memes"
      },
      {
        imageUrl: "https://images.unsplash.com/photo-1517849845537-4d257902454a?w=800&h=800&fit=crop",
        caption: "Me after one compliment"
      }
    ];

    testMemes.forEach(meme => {
      const id = randomUUID();
      this.memes.set(id, {
        id,
        ...meme,
        likes: Math.floor(Math.random() * 500),
        dislikes: Math.floor(Math.random() * 100),
        createdAt: new Date()
      });
    });
  }

  // Users
  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      createdAt: new Date()
    };
    this.users.set(id, user);
    return user;
  }

  async getUserById(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByTelegramId(telegramId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.telegramId === telegramId);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updates };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Memes
  async createMeme(insertMeme: InsertMeme): Promise<Meme> {
    const id = randomUUID();
    const meme: Meme = {
      ...insertMeme,
      id,
      likes: 0,
      dislikes: 0,
      createdAt: new Date()
    };
    this.memes.set(id, meme);
    return meme;
  }

  async getAllMemes(): Promise<Meme[]> {
    return Array.from(this.memes.values());
  }

  async getMemeById(id: string): Promise<Meme | undefined> {
    return this.memes.get(id);
  }

  async getRandomMeme(excludeIds: string[] = []): Promise<Meme | undefined> {
    const availableMemes = Array.from(this.memes.values())
      .filter(meme => !excludeIds.includes(meme.id));
    
    if (availableMemes.length === 0) return undefined;
    
    return availableMemes[Math.floor(Math.random() * availableMemes.length)];
  }

  async updateMemeStats(id: string, isLike: boolean): Promise<void> {
    const meme = this.memes.get(id);
    if (meme) {
      const updatedMeme = {
        ...meme,
        likes: isLike ? meme.likes! + 1 : meme.likes!,
        dislikes: !isLike ? meme.dislikes! + 1 : meme.dislikes!
      };
      this.memes.set(id, updatedMeme);
    }
  }

  // Reactions
  async createReaction(insertReaction: InsertReaction): Promise<Reaction> {
    const id = randomUUID();
    const reaction: Reaction = {
      ...insertReaction,
      id,
      createdAt: new Date()
    };
    this.reactions.set(id, reaction);
    return reaction;
  }

  async getUserReactions(userId: string): Promise<Reaction[]> {
    return Array.from(this.reactions.values()).filter(r => r.userId === userId);
  }

  async getUserReactionForMeme(userId: string, memeId: string): Promise<Reaction | undefined> {
    return Array.from(this.reactions.values()).find(r => 
      r.userId === userId && r.memeId === memeId
    );
  }

  // Matches
  async createMatch(insertMatch: InsertMatch): Promise<Match> {
    const id = randomUUID();
    const match: Match = {
      ...insertMatch,
      id,
      status: "active",
      createdAt: new Date()
    };
    this.matches.set(id, match);
    return match;
  }

  async getUserMatches(userId: string): Promise<Match[]> {
    return Array.from(this.matches.values()).filter(m => 
      m.user1Id === userId || m.user2Id === userId
    );
  }

  async getMatchById(id: string): Promise<Match | undefined> {
    return this.matches.get(id);
  }

  async updateMatchStatus(id: string, status: string): Promise<void> {
    const match = this.matches.get(id);
    if (match) {
      this.matches.set(id, { ...match, status });
    }
  }

  async findPotentialMatch(userId: string, memeId: string, isLike: boolean): Promise<User | undefined> {
    if (!isLike) return undefined;

    // Find other users who liked the same meme
    const sameReactions = Array.from(this.reactions.values()).filter(r => 
      r.memeId === memeId && r.isLike === true && r.userId !== userId
    );

    if (sameReactions.length === 0) return undefined;

    // Check if we already have a match with any of these users
    const existingMatches = await this.getUserMatches(userId);
    const matchedUserIds = existingMatches.flatMap(m => [m.user1Id, m.user2Id]);

    const potentialReaction = sameReactions.find(r => !matchedUserIds.includes(r.userId));
    
    if (potentialReaction) {
      return this.getUserById(potentialReaction.userId);
    }

    return undefined;
  }

  // Chat Sessions
  async createChatSession(matchId: string): Promise<ChatSession> {
    const id = randomUUID();
    const chatSession: ChatSession = {
      id,
      matchId,
      startTime: new Date(),
      endTime: null,
      isActive: true
    };
    this.chatSessions.set(id, chatSession);
    return chatSession;
  }

  async getChatSession(matchId: string): Promise<ChatSession | undefined> {
    return Array.from(this.chatSessions.values()).find(cs => cs.matchId === matchId);
  }

  async endChatSession(id: string): Promise<void> {
    const session = this.chatSessions.get(id);
    if (session) {
      this.chatSessions.set(id, {
        ...session,
        endTime: new Date(),
        isActive: false
      });
    }
  }

  async getActiveChatSessions(): Promise<ChatSession[]> {
    return Array.from(this.chatSessions.values()).filter(cs => cs.isActive);
  }

  // Messages
  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      ...insertMessage,
      id,
      createdAt: new Date()
    };
    this.messages.set(id, message);
    return message;
  }

  async getChatMessages(chatSessionId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(m => m.chatSessionId === chatSessionId)
      .sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  }
}

export const storage = new MemStorage();
