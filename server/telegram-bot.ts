import { Telegraf } from 'telegraf';
import type { IStorage } from './storage';
import type { WebSocket } from 'ws';

export function startTelegramBot(token: string, storage: IStorage, webClients: Map<string, WebSocket>) {
  if (token === "default_token") {
    console.log("Telegram bot not started - no valid token provided");
    return;
  }

  const bot = new Telegraf(token);

  // Start command
  bot.start(async (ctx) => {
    const telegramId = ctx.from.id.toString();
    
    // Check if user already exists
    let user = await storage.getUserByTelegramId(telegramId);
    
    if (!user) {
      await ctx.reply(
        "Welcome to MemeDate! 💕\nLet's set up your profile.\n\nWhat's your name?"
      );
      return;
    }

    await ctx.reply(
      `Welcome back, ${user.name}! 🎉\n\n` +
      "Commands:\n" +
      "🔥 /next - See next meme\n" +
      "👤 /profile - View your profile\n" +
      "💕 /matches - See your matches\n" +
      "💬 /help - Show all commands"
    );
  });

  // Profile setup flow
  bot.on('text', async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const text = ctx.message.text;
    
    let user = await storage.getUserByTelegramId(telegramId);
    
    if (!user && !text.startsWith('/')) {
      // User is in profile setup
      const parts = text.split(',').map(p => p.trim());
      
      if (parts.length >= 2) {
        const name = parts[0];
        const age = parseInt(parts[1]);
        const bio = parts.slice(2).join(', ') || "Meme enthusiast looking for love! 😄";
        
        if (isNaN(age) || age < 18 || age > 100) {
          await ctx.reply("Please enter a valid age between 18 and 100.");
          return;
        }
        
        user = await storage.createUser({
          name,
          age,
          bio,
          telegramId
        });
        
        await ctx.reply(
          `Great! Your profile is set up! 🎉\n\n` +
          `Name: ${name}\n` +
          `Age: ${age}\n` +
          `Bio: ${bio}\n\n` +
          "Now let's find your perfect meme match!\n" +
          "Use /next to see your first meme! 🔥"
        );
      } else {
        await ctx.reply(
          "Please enter your info in this format:\n" +
          "Name, Age, Bio (optional)\n\n" +
          "Example: Sarah, 25, Love good memes and coffee!"
        );
      }
      return;
    }
  });

  // Next meme command
  bot.command('next', async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    
    if (!user) {
      await ctx.reply("Please use /start to set up your profile first!");
      return;
    }

    // Get user's previous reactions to exclude
    const reactions = await storage.getUserReactions(user.id);
    const excludeIds = reactions.map(r => r.memeId);
    
    const meme = await storage.getRandomMeme(excludeIds);
    
    if (!meme) {
      await ctx.reply("You've seen all available memes! Check back later for more! 😄");
      return;
    }

    await ctx.replyWithPhoto(meme.imageUrl, {
      caption: `${meme.caption}\n\n❤️ ${meme.likes} likes | 👎 ${meme.dislikes} passes`,
      reply_markup: {
        inline_keyboard: [
          [
            { text: '❤️ Like', callback_data: `like_${meme.id}` },
            { text: '👎 Pass', callback_data: `dislike_${meme.id}` }
          ]
        ]
      }
    });
  });

  // Handle meme reactions
  bot.on('callback_query', async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    
    if (!user) {
      await ctx.answerCbQuery("Please use /start to set up your profile first!");
      return;
    }

    const data = 'data' in ctx.callbackQuery ? ctx.callbackQuery.data : null;
    if (!data) return;
    const [action, memeId] = data!.split('_');
    const isLike = action === 'like';

    try {
      // Check if already reacted
      const existingReaction = await storage.getUserReactionForMeme(user.id, memeId);
      if (existingReaction) {
        await ctx.answerCbQuery("You already reacted to this meme!");
        return;
      }

      const reaction = await storage.createReaction({
        userId: user.id,
        memeId,
        isLike
      });

      await storage.updateMemeStats(memeId, isLike);

      // Check for match
      const potentialMatch = await storage.findPotentialMatch(user.id, memeId, isLike);
      
      if (potentialMatch) {
        const match = await storage.createMatch({
          user1Id: user.id,
          user2Id: potentialMatch.id,
          memeId
        });
        
        const chatSession = await storage.createChatSession(match.id);
        
        await ctx.answerCbQuery("🎉 IT'S A MATCH! 🎉");
        await ctx.reply(
          `🎉 YOU MATCHED! 🎉\n\n` +
          `${potentialMatch.name}, ${potentialMatch.age}\n` +
          `${potentialMatch.bio}\n\n` +
          `You both loved the same meme! 😄\n` +
          `You have 10 minutes to chat. Good luck! 💕\n\n` +
          `Send messages here and they'll be delivered to your match!`
        );
        
        // Notify the other user if they have Telegram
        if (potentialMatch.telegramId) {
          try {
            await bot.telegram.sendMessage(
              parseInt(potentialMatch.telegramId),
              `🎉 YOU MATCHED! 🎉\n\n` +
              `${user.name}, ${user.age}\n` +
              `${user.bio}\n\n` +
              `You both loved the same meme! 😄\n` +
              `You have 10 minutes to chat. Good luck! 💕\n\n` +
              `Send messages here and they'll be delivered to your match!`
            );
          } catch (error) {
            console.error('Error notifying match via Telegram:', error);
          }
        }

        // Auto-end chat after 10 minutes
        setTimeout(async () => {
          await storage.endChatSession(chatSession.id);
          
          try {
            await bot.telegram.sendMessage(
              ctx.chat!.id,
              `⏰ Time's up with ${potentialMatch.name}!\n\n` +
              `Use /matches to see all your matches and decide if you want to continue dating! 💕`
            );
            
            if (potentialMatch.telegramId) {
              await bot.telegram.sendMessage(
                parseInt(potentialMatch.telegramId),
                `⏰ Time's up with ${user.name}!\n\n` +
                `Use /matches to see all your matches and decide if you want to continue dating! 💕`
              );
            }
          } catch (error) {
            console.error('Error sending time up notification:', error);
          }
        }, 10 * 60 * 1000);
        
      } else {
        const emoji = isLike ? '❤️' : '👎';
        await ctx.answerCbQuery(`${emoji} Reaction saved!`);
        await ctx.reply(`${emoji} Got it! Use /next to see another meme!`);
      }
    } catch (error) {
      console.error('Error processing reaction:', error);
      await ctx.answerCbQuery("Something went wrong. Please try again!");
    }
  });

  // Profile command
  bot.command('profile', async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    
    if (!user) {
      await ctx.reply("Please use /start to set up your profile first!");
      return;
    }

    const reactions = await storage.getUserReactions(user.id);
    const matches = await storage.getUserMatches(user.id);
    
    await ctx.reply(
      `👤 Your Profile:\n\n` +
      `Name: ${user.name}\n` +
      `Age: ${user.age}\n` +
      `Bio: ${user.bio}\n\n` +
      `📊 Stats:\n` +
      `Memes reacted to: ${reactions.length}\n` +
      `Matches: ${matches.length}\n` +
      `Likes given: ${reactions.filter(r => r.isLike).length}\n` +
      `Passes given: ${reactions.filter(r => !r.isLike).length}`
    );
  });

  // Matches command
  bot.command('matches', async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    
    if (!user) {
      await ctx.reply("Please use /start to set up your profile first!");
      return;
    }

    const matches = await storage.getUserMatches(user.id);
    
    if (matches.length === 0) {
      await ctx.reply("No matches yet! Keep swiping with /next to find your meme soulmate! 😄");
      return;
    }

    let matchText = `💕 Your Matches (${matches.length}):\n\n`;
    
    for (const match of matches) {
      const partnerId = match.user1Id === user.id ? match.user2Id : match.user1Id;
      const partner = await storage.getUserById(partnerId);
      const meme = await storage.getMemeById(match.memeId);
      
      if (partner && meme) {
        const statusEmoji = match.status === 'accepted' ? '✅' : 
                           match.status === 'rejected' ? '❌' : '⏳';
        
        matchText += `${statusEmoji} ${partner.name}, ${partner.age}\n`;
        matchText += `Matched on: "${meme.caption}"\n`;
        matchText += `Status: ${match.status}\n\n`;
      }
    }
    
    await ctx.reply(matchText);
  });

  // Help command
  bot.command('help', async (ctx) => {
    await ctx.reply(
      `🔥 MemeDate Commands:\n\n` +
      `/start - Set up your profile\n` +
      `/next - See next meme\n` +
      `/profile - View your profile\n` +
      `/matches - See your matches\n` +
      `/help - Show this help\n\n` +
      `💕 How it works:\n` +
      `1. React to memes with ❤️ or 👎\n` +
      `2. When someone else likes the same meme, you match!\n` +
      `3. Chat for 10 minutes\n` +
      `4. Decide if you want to continue dating!\n\n` +
      `Happy meme dating! 😄`
    );
  });

  // Handle chat messages (when users are matched)
  bot.on('text', async (ctx) => {
    const telegramId = ctx.from.id.toString();
    const user = await storage.getUserByTelegramId(telegramId);
    
    if (!user || ctx.message.text.startsWith('/')) {
      return; // Skip commands and users without profiles
    }

    // Find active chat session for this user
    const matches = await storage.getUserMatches(user.id);
    let activeChatSession = null;
    let activeMatch = null;
    
    for (const match of matches) {
      const session = await storage.getChatSession(match.id);
      if (session && session.isActive) {
        activeChatSession = session;
        activeMatch = match;
        break;
      }
    }
    
    if (!activeChatSession || !activeMatch) {
      return; // No active chat
    }

    // Save message
    const message = await storage.createMessage({
      chatSessionId: activeChatSession.id,
      senderId: user.id,
      content: ctx.message.text
    });

    // Send to partner via Telegram if they have it
    const partnerId = activeMatch.user1Id === user.id ? activeMatch.user2Id : activeMatch.user1Id;
    const partner = await storage.getUserById(partnerId);
    
    if (partner?.telegramId) {
      try {
        await bot.telegram.sendMessage(
          parseInt(partner.telegramId),
          `💬 ${user.name}: ${ctx.message.text}`
        );
      } catch (error) {
        console.error('Error forwarding message to partner:', error);
      }
    }

    // Also send to web client if connected
    const webSocket = webClients.get(partnerId);
    if (webSocket && webSocket.readyState === 1) { // WebSocket.OPEN
      webSocket.send(JSON.stringify({
        type: 'newMessage',
        message
      }));
    }
  });

  bot.launch().then(() => {
    console.log('Telegram bot started successfully');
  }).catch(error => {
    console.error('Failed to start Telegram bot:', error);
  });

  // Graceful shutdown
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}
