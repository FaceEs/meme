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

  // Track users actively searching for matches
  const searchingUsers = new Set<string>();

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

  // Get user profile
  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUserById(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ error: "Failed to get user" });
    }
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

      res.json({ reaction });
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

  app.get("/api/matches/:matchId", async (req, res) => {
    const match = await storage.getMatchById(req.params.matchId);
    if (!match) {
      return res.status(404).json({ error: "Match not found" });
    }
    res.json(match);
  });

  app.put("/api/matches/:matchId", async (req, res) => {
    const { status } = req.body;
    await storage.updateMatchStatus(req.params.matchId, status);
    res.json({ success: true });
  });

  // Update user location
  app.put("/api/users/:id/location", async (req, res) => {
    try {
      const { latitude, longitude } = req.body;
      await storage.updateUserLocation(req.params.id, latitude, longitude);
      res.json({ success: true });
    } catch (error) {
      console.error("Location update error:", error);
      res.status(500).json({ error: "Failed to update location" });
    }
  });

  // Find match with improved logic
  app.post("/api/matches/search", async (req, res) => {
    try {
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ error: "User ID required" });
      }

      // Get current user
      const currentUser = await storage.getUserById(userId);
      if (!currentUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Check if user already has an active match
      const existingMatches = await storage.getUserMatches(userId);
      const activeMatch = existingMatches.find(m => m.status === 'pending');

      if (activeMatch) {
        return res.json({ success: false, message: "Already in an active match" });
      }

      // Add user to searching list
      searchingUsers.add(userId);

      // Find compatible online users who are also actively searching
      const availablePartners = await storage.findCompatibleUsers(userId);
      const compatibleSearchingPartners = availablePartners.filter(partner => 
        searchingUsers.has(partner.id) && clients.has(partner.id)
      );

      if (compatibleSearchingPartners.length === 0) {
        return res.json({ success: false, message: "No compatible users searching for matches" });
      }

      // Pick a random compatible searching user
      const partner = compatibleSearchingPartners[Math.floor(Math.random() * compatibleSearchingPartners.length)];

      // Remove both users from searching
      searchingUsers.delete(userId);
      searchingUsers.delete(partner.id);

      // Create match
      const match = await storage.createMatch(userId, partner.id);

      // Create chat session
      const chatSession = await storage.createChatSession(match.id);

      // Notify both users via WebSocket
      const userWs = clients.get(userId);
      const partnerWs = clients.get(partner.id);

      if (userWs) {
        userWs.send(JSON.stringify({
          type: 'match',
          match,
          partner,
          chatSessionId: chatSession.id
        }));
      }

      if (partnerWs) {
        partnerWs.send(JSON.stringify({
          type: 'match',
          match,
          partner: currentUser,
          chatSessionId: chatSession.id
        }));
      }

      res.json({ success: true, match, partner });
    } catch (error) {
      console.error("Match search error:", error);
      res.status(500).json({ error: "Failed to search for match" });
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

    // Listen for WebSocket messages
    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());

        if (data.type === 'sendMessage') {
          // Save message to database
          const savedMessage = await storage.createMessage({
            chatSessionId: data.chatSessionId,
            senderId: data.senderId,
            content: data.content
          });

          // Forward to partner
          const match = await storage.getMatchById(data.matchId);
          if (match) {
            const partnerId = match.user1Id === data.senderId ? match.user2Id : match.user1Id;
            const partnerWs = clients.get(partnerId);

            if (partnerWs && partnerWs.readyState === 1) {
              partnerWs.send(JSON.stringify({
                type: 'newMessage',
                message: savedMessage,
                chatSessionId: data.chatSessionId
              }));
            }
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    // Auto-end chat sessions after 10 minutes
    setTimeout(() => {
      // Find active chat sessions for this user and end them
      const endUserChatSessions = async () => {
        try {
          const matches = await storage.getUserMatches(userId);
          for (const match of matches) {
            const chatSession = await storage.getChatSession(match.id);
            if (chatSession && chatSession.isActive) {
              // End the chat session
              await storage.endChatSession(chatSession.id);

              // Notify both users
              const user1Ws = clients.get(match.user1Id);
              const user2Ws = clients.get(match.user2Id);

              const chatEndMessage = {
                type: 'chatEnded',
                matchId: match.id,
                chatSessionId: chatSession.id
              };

              if (user1Ws && user1Ws.readyState === 1) {
                user1Ws.send(JSON.stringify(chatEndMessage));
              }

              if (user2Ws && user2Ws.readyState === 1) {
                user2Ws.send(JSON.stringify(chatEndMessage));
              }
            }
          }
        } catch (error) {
          console.error('Error ending chat sessions:', error);
        }
      };

      endUserChatSessions();
    }, 10 * 60 * 1000); // 10 minutes

    ws.on('close', () => {
      if (userId) {
        clients.delete(userId);
        searchingUsers.delete(userId); // Remove from searching when disconnected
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