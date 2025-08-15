import { type User, type InsertUser, type Meme, type InsertMeme, type Reaction, type InsertReaction, type Match, type InsertMatch, type ChatSession, type Message, type InsertMessage } from "@shared/schema";
import { randomUUID } from "crypto";
import { eq, ne } from "drizzle-orm"; // Assuming drizzle-orm is used for database operations

// Placeholder for actual database tables if using Drizzle ORM
// const users = ...; 

export interface IStorage {
  // Users
  createUser(user: InsertUser): Promise<User>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByTelegramId(telegramId: string): Promise<User | undefined>;
  updateUser(id: string, updates: Partial<User>): Promise<User | undefined>;
  updateUserLocation(id: string, latitude: string, longitude: string): Promise<void>;
  findCompatibleUsers(userId: string): Promise<User[]>;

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
  acceptMatch(matchId: string, userId: string): Promise<any>;
  declineMatch(matchId: string): Promise<void>;
  getAllUsers(): Promise<User[]>;

  // Chat Sessions
  createChatSession(matchId: string): Promise<ChatSession>;
  getChatSession(matchId: string): Promise<ChatSession | undefined>;
  endChatSession(id: string): Promise<void>;
  getActiveChatSessions(): Promise<ChatSession[]>;

  // Messages
  createMessage(message: { chatSessionId: string; senderId: string; content: string }): Promise<Message>;
  getChatMessages(sessionId: string): Promise<Message[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User> = new Map();
  private memes: Map<string, Meme> = new Map();
  private reactions: Map<string, Reaction> = new Map();
  private matches: Map<string, Match> = new Map();
  private chatSessions: Map<string, ChatSession> = new Map();
  private messages: Map<string, Message> = new Map();

  // Assuming 'db' is an instance of your database client (e.g., Drizzle's db instance)
  // private db: any; 

  constructor(/* db: any */) {
    // this.db = db;
    this.initializeTestData();
  }

  private initializeTestData() {
    // Create test users first
    const testUsers = [
      {
        name: "Анна",
        age: 24,
        bio: "Обожаю мемы про программистов и котиков 😸",
        telegramId: null,
        gender: "female",
        searchGoals: JSON.stringify(["relationship", "friendship"]),
        searchAgeMin: 20,
        searchAgeMax: 30,
        searchGender: "male",
        searchDistanceKm: 50,
        latitude: "55.7558", // Moscow
        longitude: "37.6173",
        locationUpdatedAt: new Date()
      },
      {
        name: "Максим",
        age: 26,
        bio: "Мемы - это моя жизнь! Ищу партнера для смеха 😄",
        telegramId: null,
        gender: "male",
        searchGoals: JSON.stringify(["dating", "friendship"]),
        searchAgeMin: 22,
        searchAgeMax: 28,
        searchGender: "female",
        searchDistanceKm: 100,
        latitude: "55.7558", // Moscow
        longitude: "37.6173",
        locationUpdatedAt: new Date()
      },
      {
        name: "София",
        age: 22,
        bio: "Если не смеешься над мемами - мы не подходим друг другу",
        telegramId: null,
        gender: "female",
        searchGoals: JSON.stringify(["dating"]),
        searchAgeMin: 24,
        searchAgeMax: 35,
        searchGender: "male",
        searchDistanceKm: 75,
        latitude: "59.9343", // Saint Petersburg
        longitude: "30.3351",
        locationUpdatedAt: new Date()
      }
    ];

    testUsers.forEach(userData => {
      const id = randomUUID();
      this.users.set(id, {
        ...userData,
        id,
        createdAt: new Date()
      });
    });

    // Only 2 different images but many meme variations
    const memeTemplates = [
      {
        imageUrl: "https://images.unsplash.com/photo-1611605698323-b1e99cfd37ea?w=800&h=800&fit=crop",
        captions: [
          "Когда пытаешься работать, но есть Netflix",
          "Я: сегодня буду продуктивным\nТакже я:",
          "Понедельник vs пятница",
          "Когда дедлайн завтра, а ты смотришь мемы",
          "Моя мотивация работать:",
          "Планы на день vs реальность",
          "Когда босс спрашивает как дела с проектом",
          "Я и моя продуктивность",
          "Попытки сосредоточиться на работе",
          "Когда говорят что Netflix это плохо",
          "Мой график работы:",
          "Попытки быть взрослым",
          "Когда нужно работать, но есть интернет",
          "Моя концентрация на работе",
          "Планы vs прокрастинация",
          "Когда пытаешься быть серьезным",
          "Рабочий настрой в понедельник",
          "Попытки следовать расписанию",
          "Мотивация после обеда",
          "Когда коллега спрашивает чем занят",
          "Я и deadlines",
          "Попытки работать из дома",
          "Когда включаешь 'фоковый режим'",
          "Планирование vs реальность",
          "Моя эффективность после кофе"
        ]
      },
      {
        imageUrl: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=800&h=800&fit=crop",
        captions: [
          "Я объясняю свой код резиновой уточке",
          "Когда код работает, но ты не знаешь почему",
          "Дебаг в 3 утра:",
          "Когда наконец нашел баг",
          "Объясняю код коллеге:",
          "Код после рефакторинга:",
          "Когда добавил одну строчку и все сломалось",
          "Попытки понять код прошлого себя",
          "Когда тестируешь в продакшене",
          "Мой код vs код из интернета",
          "Когда работает с первого раза",
          "Объяснение архитектуры проекта",
          "Код после code review",
          "Попытки оптимизировать производительность",
          "Когда фикс создает новые баги",
          "Мой CSS код:",
          "Попытки написать документацию",
          "Код в начале проекта vs в конце",
          "Когда Git merge conflicts",
          "Объясняю почему нужен рефакторинг",
          "Мой код без комментариев",
          "Попытки следовать best practices",
          "Когда код проходит все тесты",
          "Debugging session at 2am:",
          "Мой JavaScript код:"
        ]
      }
    ];

    // Create ~50 memes using only 2 images
    memeTemplates.forEach(template => {
      template.captions.forEach(caption => {
        const id = randomUUID();
        this.memes.set(id, {
          id,
          imageUrl: template.imageUrl,
          videoUrl: null,
          caption,
          likes: Math.floor(Math.random() * 500),
          dislikes: Math.floor(Math.random() * 100),
          createdAt: new Date()
        });
      });
    });

    // Add some reactions from test users
    const userIds = Array.from(this.users.keys());
    const memeIds = Array.from(this.memes.keys()).slice(0, 20); // First 20 memes

    userIds.forEach(userId => {
      // Each user reacts to 8-12 random memes
      const numReactions = 8 + Math.floor(Math.random() * 5);
      const shuffledMemes = [...memeIds].sort(() => 0.5 - Math.random()).slice(0, numReactions);

      shuffledMemes.forEach(memeId => {
        const id = randomUUID();
        const isLike = Math.random() > 0.3; // 70% chance to like
        this.reactions.set(id, {
          id,
          userId,
          memeId,
          isLike,
          createdAt: new Date()
        });

        // Update meme stats
        const meme = this.memes.get(memeId);
        if (meme) {
          this.memes.set(memeId, {
            ...meme,
            likes: isLike ? (meme.likes || 0) + 1 : (meme.likes || 0),
            dislikes: !isLike ? (meme.dislikes || 0) + 1 : (meme.dislikes || 0)
          });
        }
      });
    });

    // Create some matches between test users
    const matches = [
      { user1: userIds[0], user2: userIds[1], meme: memeIds[0] },
      { user1: userIds[1], user2: userIds[2], meme: memeIds[3] },
      { user1: userIds[0], user2: userIds[2], meme: memeIds[7] }
    ];

    matches.forEach(matchData => {
      const id = randomUUID();
      this.matches.set(id, {
        id,
        user1Id: matchData.user1,
        user2Id: matchData.user2,
        memeId: matchData.meme,
        status: "active",
        user1Accepted: true, // For simplicity in test data
        user2Accepted: true, // For simplicity in test data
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
      bio: insertUser.bio || "",
      telegramId: insertUser.telegramId || null,
      createdAt: new Date(),
      // Initialize new fields with default values
      gender: insertUser.gender || "any",
      searchGoals: insertUser.searchGoals || JSON.stringify(["friendship"]), // Default to friendship
      searchAgeMin: insertUser.searchAgeMin || 18,
      searchAgeMax: insertUser.searchAgeMax || 99,
      searchGender: insertUser.searchGender || "any",
      searchDistanceKm: insertUser.searchDistanceKm || 50,
      latitude: insertUser.latitude || null,
      longitude: insertUser.longitude || null,
      locationUpdatedAt: insertUser.locationUpdatedAt || null,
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

    // Ensure new fields are handled if provided in updates
    const updatedUser = { 
      ...user, 
      ...updates,
      gender: updates.gender !== undefined ? updates.gender : user.gender,
      searchGoals: updates.searchGoals !== undefined ? updates.searchGoals : user.searchGoals,
      searchAgeMin: updates.searchAgeMin !== undefined ? updates.searchAgeMin : user.searchAgeMin,
      searchAgeMax: updates.searchAgeMax !== undefined ? updates.searchAgeMax : user.searchAgeMax,
      searchGender: updates.searchGender !== undefined ? updates.searchGender : user.searchGender,
      searchDistanceKm: updates.searchDistanceKm !== undefined ? updates.searchDistanceKm : user.searchDistanceKm,
      latitude: updates.latitude !== undefined ? updates.latitude : user.latitude,
      longitude: updates.longitude !== undefined ? updates.longitude : user.longitude,
      locationUpdatedAt: updates.locationUpdatedAt !== undefined ? updates.locationUpdatedAt : user.locationUpdatedAt,
    };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async updateUserLocation(id: string, latitude: string, longitude: string): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      this.users.set(id, {
        ...user,
        latitude,
        longitude,
        locationUpdatedAt: new Date()
      });
    }
  }

  // Calculate distance between two coordinates using Haversine formula
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  async findCompatibleUsers(userId: string): Promise<User[]> {
    const currentUser = await this.getUserById(userId);
    if (!currentUser) return [];

    // Get all users except current user
    const allUsers = Array.from(this.users.values()).filter(user => user.id !== userId);

    const compatibleUsers = allUsers.filter(user => {
      // Parse search goals
      const currentUserGoals = currentUser.searchGoals ? JSON.parse(currentUser.searchGoals) : [];
      const userGoals = user.searchGoals ? JSON.parse(user.searchGoals) : [];

      // Check if goals are compatible (at least one common goal)
      const hasCommonGoals = currentUserGoals.some((goal: string) => userGoals.includes(goal));
      if (!hasCommonGoals && currentUserGoals.length > 0 && userGoals.length > 0) {
        return false;
      }

      // Check gender preferences
      if (currentUser.searchGender && currentUser.searchGender !== 'any' && user.gender !== currentUser.searchGender) {
        return false;
      }
      if (user.searchGender && user.searchGender !== 'any' && currentUser.gender !== user.searchGender) {
        return false;
      }

      // Check age preferences
      if (currentUser.searchAgeMin !== undefined && user.age < currentUser.searchAgeMin) {
        return false;
      }
      if (currentUser.searchAgeMax !== undefined && user.age > currentUser.searchAgeMax) {
        return false;
      }
      if (user.searchAgeMin !== undefined && currentUser.age < user.searchAgeMin) {
        return false;
      }
      if (user.searchAgeMax !== undefined && currentUser.age > user.searchAgeMax) {
        return false;
      }

      // Check distance if both users have location
      if (currentUser.latitude && currentUser.longitude && user.latitude && user.longitude) {
        const distance = this.calculateDistance(
          parseFloat(currentUser.latitude),
          parseFloat(currentUser.longitude),
          parseFloat(user.latitude),
          parseFloat(user.longitude)
        );

        const maxDistance = Math.min(
          currentUser.searchDistanceKm || 50,
          user.searchDistanceKm || 50
        );

        if (distance > maxDistance) {
          return false;
        }
      }

      return true;
    });

    return compatibleUsers;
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

    if (availableMemes.length === 0) {
      // If no memes available, return a random meme from all
      const allMemes = Array.from(this.memes.values());
      if (allMemes.length === 0) return undefined;
      return allMemes[Math.floor(Math.random() * allMemes.length)];
    }

    return availableMemes[Math.floor(Math.random() * availableMemes.length)];
  }

  async updateMemeStats(id: string, isLike: boolean): Promise<void> {
    const meme = this.memes.get(id);
    if (meme) {
      const updatedMeme = {
        ...meme,
        likes: isLike ? (meme.likes || 0) + 1 : (meme.likes || 0),
        dislikes: !isLike ? (meme.dislikes || 0) + 1 : (meme.dislikes || 0)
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
      id,
      user1Id: insertMatch.user1Id,
      user2Id: insertMatch.user2Id,
      status: insertMatch.status || "active",
      user1Accepted: insertMatch.user1Accepted || false,
      user2Accepted: insertMatch.user2Accepted || false,
      expiresAt: insertMatch.expiresAt || null,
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

  async getMatchById(matchId: string): Promise<Match | undefined> {
    return this.matches.get(matchId);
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

    console.log(`Looking for matches for user ${userId} on meme ${memeId}`);
    console.log(`Found ${sameReactions.length} other users who liked this meme`);

    if (sameReactions.length === 0) return undefined;

    // Check if we already have a match with any of these users
    const existingMatches = await this.getUserMatches(userId);
    const matchedUserIds = existingMatches.flatMap(m => [m.user1Id, m.user2Id]);

    console.log(`User already matched with: ${matchedUserIds.join(', ')}`);

    const potentialReaction = sameReactions.find(r => !matchedUserIds.includes(r.userId));

    if (potentialReaction) {
      console.log(`Found potential match with user ${potentialReaction.userId}`);
      return this.getUserById(potentialReaction.userId);
    }

    console.log('No new matches found');
    return undefined;
  }

  async acceptMatch(matchId: string, userId: string): Promise<any> {
    const match = this.matches.get(matchId);
    if (!match) {
      throw new Error('Match not found');
    }

    // Check if match expired
    if (match.expiresAt && new Date() > new Date(match.expiresAt)) {
      match.status = 'expired';
      return { success: false, error: 'Match expired' };
    }

    // Update user acceptance
    if (match.user1Id === userId) {
      match.user1Accepted = true;
    } else if (match.user2Id === userId) {
      match.user2Accepted = true;
    }

    // Check if both accepted
    if (match.user1Accepted && match.user2Accepted) {
      match.status = 'accepted';

      // Create chat session
      const chatSessionId = randomUUID();
      const chatSession: ChatSession = {
        id: chatSessionId,
        matchId: matchId,
        startTime: new Date(),
        endTime: null,
        isActive: true
      };
      this.chatSessions.set(chatSessionId, chatSession);

      return { success: true, chatStarted: true, chatSessionId };
    }

    return { success: true, chatStarted: false };
  }

  async declineMatch(matchId: string): Promise<void> {
    const match = this.matches.get(matchId);
    if (match) {
      match.status = 'declined';
    }
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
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
  async createMessage(data: { chatSessionId: string; senderId: string; content: string }): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      ...data,
      id,
      createdAt: new Date()
    };
    this.messages.set(id, message);
    return message;
  }

  async getChatMessages(sessionId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(message => message.chatSessionId === sessionId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }
}

export const storage = new MemStorage();