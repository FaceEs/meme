import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertUserSchema, insertReactionSchema, insertMessageSchema } from "@shared/schema";
import { startTelegramBot } from "./telegram-bot";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time chat
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  const clients = new Map<string, WebSocket>();

  // User routes
  app.post("/api/users", async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      const user = await storage.createUser(userData);
      res.json(user);
    } catch (error) {
      res.status(400).json({ error: "Invalid user data" });
    }
  });

  app.get("/api/users/:id", async (req, res) => {
    const user = await storage.getUserById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(user);
  });

  app.put("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.updateUser(req.params.id, req.body);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(400).json({ error: "Invalid update data" });
    }
  });

  // Meme routes
  app.get("/api/memes/random", async (req, res) => {
    const { excludeIds } = req.query;
    const excludeArray = excludeIds && excludeIds !== '' ? (excludeIds as string).split(',').filter(id => id.trim()) : [];
    const meme = await storage.getRandomMeme(excludeArray);
    
    if (!meme) {
      return res.status(404).json({ error: "No memes available" });
    }
    
    res.json(meme);
  });

  app.get("/api/memes", async (req, res) => {
    const memes = await storage.getAllMemes();
    res.json(memes);
  });

  // Reaction routes
  app.post("/api/reactions", async (req, res) => {
    try {
      const reactionData = insertReactionSchema.parse(req.body);
      
      // Check if user already reacted to this meme
      const existingReaction = await storage.getUserReactionForMeme(
        reactionData.userId, 
        reactionData.memeId
      );
      
      if (existingReaction) {
        return res.status(400).json({ error: "Already reacted to this meme" });
      }

      const reaction = await storage.createReaction(reactionData);
      
      // Update meme stats
      await storage.updateMemeStats(reactionData.memeId, reactionData.isLike);
      
      // Check for potential match
      let match = null;
      const potentialMatch = await storage.findPotentialMatch(
        reactionData.userId, 
        reactionData.memeId, 
        reactionData.isLike
      );
      
      if (potentialMatch) {
        match = await storage.createMatch({
          user1Id: reactionData.userId,
          user2Id: potentialMatch.id,
          memeId: reactionData.memeId
        });
        
        // Create chat session
        const chatSession = await storage.createChatSession(match.id);
        
        // Notify both users via WebSocket if connected
        const user1Socket = clients.get(reactionData.userId);
        const user2Socket = clients.get(potentialMatch.id);
        
        const matchData = {
          type: 'match',
          match,
          chatSessionId: chatSession.id,
          partner: reactionData.userId === match.user1Id ? potentialMatch : 
                   await storage.getUserById(match.user1Id)
        };
        
        if (user1Socket && user1Socket.readyState === WebSocket.OPEN) {
          user1Socket.send(JSON.stringify(matchData));
        }
        if (user2Socket && user2Socket.readyState === WebSocket.OPEN) {
          user2Socket.send(JSON.stringify(matchData));
        }
        
        // Auto-end chat session after 10 minutes
        setTimeout(async () => {
          await storage.endChatSession(chatSession.id);
          
          const endData = { type: 'chatEnded', chatSessionId: chatSession.id };
          if (user1Socket && user1Socket.readyState === WebSocket.OPEN) {
            user1Socket.send(JSON.stringify(endData));
          }
          if (user2Socket && user2Socket.readyState === WebSocket.OPEN) {
            user2Socket.send(JSON.stringify(endData));
          }
        }, 10 * 60 * 1000); // 10 minutes
      }
      
      res.json({ reaction, match });
    } catch (error) {
      res.status(400).json({ error: "Invalid reaction data" });
    }
  });

  app.get("/api/users/:userId/reactions", async (req, res) => {
    const reactions = await storage.getUserReactions(req.params.userId);
    res.json(reactions);
  });

  // Match routes
  app.get("/api/users/:userId/matches", async (req, res) => {
    const matches = await storage.getUserMatches(req.params.userId);
    res.json(matches);
  });

  app.put("/api/matches/:matchId", async (req, res) => {
    const { status } = req.body;
    await storage.updateMatchStatus(req.params.matchId, status);
    res.json({ success: true });
  });

  // New match search endpoint
  app.post("/api/matches/search", async (req, res) => {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ error: "User ID required" });
      }

      // Find a random online user (for testing, all users are "online")
      const allUsers = await storage.getAllUsers();
      const otherUsers = allUsers.filter(u => u.id !== userId);
      
      if (otherUsers.length === 0) {
        return res.json({ match: null, partner: null, message: "Никого не найдено" });
      }

      // Pick a random user
      const randomUser = otherUsers[Math.floor(Math.random() * otherUsers.length)];
      
      // Create a pending match with 30-second expiry
      const expiresAt = new Date(Date.now() + 30 * 1000); // 30 seconds from now
      
      const match = await storage.createMatch({
        user1Id: userId,
        user2Id: randomUser.id,
        user1Accepted: false,
        user2Accepted: false,
        expiresAt: expiresAt,
        status: "pending"
      });

      res.json({ match, partner: randomUser });
    } catch (error) {
      console.error('Match search error:', error);
      res.status(500).json({ error: "Search failed" });
    }
  });

  app.post("/api/matches/:id/accept", async (req, res) => {
    try {
      const { userId } = req.body;
      const matchId = req.params.id;
      
      const result = await storage.acceptMatch(matchId, userId);
      res.json(result);
    } catch (error) {
      console.error('Match accept error:', error);
      res.status(500).json({ error: "Accept failed" });
    }
  });

  app.post("/api/matches/:id/decline", async (req, res) => {
    try {
      const matchId = req.params.id;
      await storage.declineMatch(matchId);
      res.json({ success: true });
    } catch (error) {
      console.error('Match decline error:', error);
      res.status(500).json({ error: "Decline failed" });
    }
  });

  // Chat routes
  app.get("/api/matches/:matchId/chat", async (req, res) => {
    const chatSession = await storage.getChatSession(req.params.matchId);
    if (!chatSession) {
      return res.status(404).json({ error: "Chat session not found" });
    }
    res.json(chatSession);
  });

  app.get("/api/chat/:sessionId/messages", async (req, res) => {
    const messages = await storage.getChatMessages(req.params.sessionId);
    res.json(messages);
  });

  // WebSocket connection handling
  wss.on('connection', (ws, req) => {
    const url = new URL(req.url!, `http://${req.headers.host}`);
    const userId = url.searchParams.get('userId');
    
    if (userId) {
      clients.set(userId, ws);
    }

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'sendMessage') {
          const messageData = insertMessageSchema.parse({
            chatSessionId: message.chatSessionId,
            senderId: message.senderId,
            content: message.content
          });
          
          const newMessage = await storage.createMessage(messageData);
          
          // Broadcast to all clients in the chat session
          const chatSession = await storage.getChatSession(message.matchId);
          if (chatSession) {
            const match = await storage.getMatchById(chatSession.matchId);
            if (match) {
              const recipientId = match.user1Id === message.senderId ? match.user2Id : match.user1Id;
              const recipientSocket = clients.get(recipientId);
              
              if (recipientSocket && recipientSocket.readyState === WebSocket.OPEN) {
                recipientSocket.send(JSON.stringify({
                  type: 'newMessage',
                  message: newMessage
                }));
              }
            }
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      if (userId) {
        clients.delete(userId);
      }
    });
  });

  // Check for expired chat sessions every minute
  setInterval(async () => {
    const activeSessions = await storage.getActiveChatSessions();
    const now = new Date();
    
    for (const session of activeSessions) {
      const startTime = new Date(session.startTime!);
      const elapsed = now.getTime() - startTime.getTime();
      
      if (elapsed >= 10 * 60 * 1000) { // 10 minutes
        await storage.endChatSession(session.id);
        
        // Notify clients
        const match = await storage.getMatchById(session.matchId);
        if (match) {
          const user1Socket = clients.get(match.user1Id);
          const user2Socket = clients.get(match.user2Id);
          
          const endData = { type: 'chatEnded', chatSessionId: session.id };
          
          if (user1Socket && user1Socket.readyState === WebSocket.OPEN) {
            user1Socket.send(JSON.stringify(endData));
          }
          if (user2Socket && user2Socket.readyState === WebSocket.OPEN) {
            user2Socket.send(JSON.stringify(endData));
          }
        }
      }
    }
  }, 60000); // Check every minute

  // Start Telegram bot
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || "default_token";
  startTelegramBot(telegramToken, storage, clients);

  return httpServer;
}
