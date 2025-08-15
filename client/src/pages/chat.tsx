import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useWebSocket } from "@/hooks/use-websocket";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Send, Clock, Heart, X } from "lucide-react";
import { useLocation } from "wouter";
import type { User, Match, ChatSession, Message } from "@shared/schema";

interface ChatProps {
  currentUser: User | null;
  matchId: string;
}

export default function Chat({ currentUser, matchId }: ChatProps) {
  const [, setLocation] = useLocation();
  const [messageInput, setMessageInput] = useState("");
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [chatEnded, setChatEnded] = useState(false);
  const [showDecision, setShowDecision] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { lastMessage, sendMessage } = useWebSocket(currentUser?.id);

  // Fetch match details
  const { data: match } = useQuery<Match>({
    queryKey: ['/api/matches', matchId],
    queryFn: async () => {
      const response = await fetch(`/api/matches/${matchId}`);
      if (!response.ok) throw new Error('Failed to fetch match');
      return response.json();
    },
    enabled: !!matchId,
  });

  // Fetch chat session
  const { data: chatSession } = useQuery<ChatSession>({
    queryKey: ['/api/matches', matchId, 'chat'],
    queryFn: async () => {
      const response = await fetch(`/api/matches/${matchId}/chat`);
      if (!response.ok) throw new Error('Failed to fetch chat session');
      return response.json();
    },
    enabled: !!matchId,
  });

  // Fetch messages
  const { data: messages = [], refetch: refetchMessages } = useQuery<Message[]>({
    queryKey: ['/api/chat', chatSession?.id, 'messages'],
    queryFn: async () => {
      const response = await fetch(`/api/chat/${chatSession!.id}/messages`);
      if (!response.ok) throw new Error('Failed to fetch messages');
      return response.json();
    },
    enabled: !!chatSession?.id,
    refetchInterval: 1000,
  });

  // Update match status mutation
  const updateMatchMutation = useMutation({
    mutationFn: async (status: string) => {
      const response = await fetch(`/api/matches/${matchId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error('Failed to update match');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/matches'] });
      setLocation('/matches');
    },
  });

  // Listen for WebSocket messages
  useEffect(() => {
    if (lastMessage?.type === 'newMessage') {
      refetchMessages();
    }
    if (lastMessage?.type === 'chatEnded') {
      setChatEnded(true);
      setShowDecision(true);
    }
  }, [lastMessage, refetchMessages]);

  // Calculate time remaining
  useEffect(() => {
    if (!chatSession || !chatSession.isActive) return;

    const startTime = new Date(chatSession.startTime!).getTime();
    const tenMinutes = 10 * 60 * 1000; // 10 minutes in milliseconds

    const updateTimer = () => {
      const now = new Date().getTime();
      const elapsed = now - startTime;
      const remaining = Math.max(0, tenMinutes - elapsed);
      
      if (remaining === 0) {
        setChatEnded(true);
        setShowDecision(true);
      } else {
        setTimeRemaining(remaining);
      }
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);

    return () => clearInterval(timer);
  }, [chatSession]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !chatSession || chatEnded) return;

    sendMessage({
      type: 'sendMessage',
      chatSessionId: chatSession.id,
      senderId: currentUser!.id,
      content: messageInput.trim(),
      matchId: matchId,
    });

    setMessageInput("");
  };

  const handleDecision = (accept: boolean) => {
    updateMatchMutation.mutate(accept ? 'accepted' : 'rejected');
  };

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Please create a profile first!</p>
          <Button onClick={() => setLocation("/")} className="mt-4">
            Go to Home
          </Button>
        </div>
      </div>
    );
  }

  if (!match || !chatSession) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse-fast text-4xl mb-4">💬</div>
          <p className="text-gray-600">Loading chat...</p>
        </div>
      </div>
    );
  }

  // Get partner info
  const partnerId = match.user1Id === currentUser.id ? match.user2Id : match.user1Id;

  // Fetch partner info
  const { data: partner } = useQuery<User>({
    queryKey: ['/api/users', partnerId],
    queryFn: async () => {
      const response = await fetch(`/api/users/${partnerId}`);
      if (!response.ok) throw new Error('Failed to fetch partner');
      return response.json();
    },
    enabled: !!partnerId,
  });

  // Show decision screen if chat ended
  if (showDecision && chatEnded) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <header className="bg-gradient-to-r from-secondary to-success p-4 text-white">
          <div className="flex items-center space-x-3">
            <button onClick={() => setLocation('/matches')} data-testid="button-back">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-lg font-semibold">Time's Up!</h1>
          </div>
        </header>

        <main className="p-4">
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-2">⏰ Chat Session Ended</h2>
            <p className="text-gray-600">How was your chat experience?</p>
          </div>

          {/* Partner Summary */}
          <Card className="shadow-lg mb-6">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-gradient-to-br from-gray-200 to-gray-400 flex items-center justify-center text-2xl">
                  👤
                </div>
                <div>
                  <h3 className="text-lg font-semibold" data-testid="partner-summary">
                    Match #{partnerId.slice(0, 8)}
                  </h3>
                  <p className="text-sm text-gray-600">You both loved the same meme! 😄</p>
                  <div className="flex space-x-1 mt-1">
                    <span className="text-xs bg-accent text-gray-800 px-2 py-1 rounded-full">Funny</span>
                    <span className="text-xs bg-success text-gray-800 px-2 py-1 rounded-full">Kind</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Decision Buttons */}
          <div className="space-y-3">
            <Button 
              onClick={() => handleDecision(true)}
              disabled={updateMatchMutation.isPending}
              className="w-full bg-success hover:bg-success/90 text-white py-4 text-lg font-semibold flex items-center justify-center space-x-2"
              data-testid="button-accept-match"
            >
              <Heart size={20} />
              <span>Continue Dating! 💕</span>
            </Button>
            <Button 
              onClick={() => handleDecision(false)}
              disabled={updateMatchMutation.isPending}
              variant="outline"
              className="w-full py-4 text-lg font-semibold flex items-center justify-center space-x-2"
              data-testid="button-reject-match"
            >
              <X size={20} />
              <span>Not a Match</span>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen flex flex-col">
      {/* Chat Header */}
      <header className="bg-gradient-to-r from-secondary to-success text-white">
        <div className="flex items-center justify-between p-4">
          {/* Left - Close button */}
          <button onClick={() => setLocation('/matches')} data-testid="button-back-to-matches">
            <X size={20} />
          </button>
          
          {/* Center - Avatar and name */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white bg-white/20">
              <div className="w-full h-full bg-gradient-to-br from-white/20 to-white/10 flex items-center justify-center text-lg">
                👤
              </div>
            </div>
            <div className="text-center">
              <h3 className="font-semibold" data-testid="chat-partner-name">
                {partner?.name || 'Loading...'}
              </h3>
              <p className="text-xs opacity-90">
                {chatEnded ? "Chat ended" : "Online now"}
              </p>
            </div>
          </div>
          
          {/* Right - Heart button */}
          <button 
            onClick={() => handleDecision(true)}
            disabled={chatEnded || updateMatchMutation.isPending}
            className="p-2 rounded-full hover:bg-white/20 transition-colors disabled:opacity-50"
            data-testid="button-heart"
          >
            <Heart size={20} fill={chatEnded ? 'transparent' : 'currentColor'} />
          </button>
        </div>
        
        {/* Timer below header */}
        {timeRemaining !== null && !chatEnded && (
          <div className="text-center pb-4">
            <div className="text-2xl font-bold flex items-center justify-center space-x-1" data-testid="chat-timer">
              <Clock size={20} />
              <span>{formatTime(timeRemaining)}</span>
            </div>
            <div className="text-xs opacity-90">remaining</div>
          </div>
        )}
      </header>

      {/* Messages */}
      <main className="flex-1 p-4 overflow-y-auto">
        <div className="space-y-4 mb-4">
          {messages && messages.length > 0 ? (
            messages.map((message) => (
              <div 
                key={message.id}
                className={`flex ${message.senderId === currentUser.id ? 'justify-end' : 'space-x-2'}`}
              >
                {message.senderId !== currentUser.id && (
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-300 flex-shrink-0">
                    <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-400 flex items-center justify-center text-sm">
                      👤
                    </div>
                  </div>
                )}
                
                <div 
                  className={`max-w-xs px-4 py-2 rounded-2xl ${
                    message.senderId === currentUser.id
                      ? 'bg-primary text-white rounded-tr-md'
                      : 'bg-gray-100 text-gray-900 rounded-tl-md'
                  }`}
                  data-testid={`message-${message.id}`}
                >
                  <p className="text-sm">{message.content}</p>
                  <span className={`text-xs ${
                    message.senderId === currentUser.id ? 'opacity-75' : 'text-gray-500'
                  }`}>
                    {new Date(message.createdAt!).toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">👋</div>
              <p className="text-gray-600">Say hello to start the conversation!</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Chat Input */}
      {!chatEnded && (
        <footer className="p-4 border-t border-gray-200">
          <form onSubmit={handleSendMessage} className="flex space-x-2 mb-2">
            <Input
              type="text"
              placeholder="Type a message..."
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              className="flex-1"
              disabled={chatEnded}
              data-testid="input-message"
            />
            <Button 
              type="submit"
              disabled={!messageInput.trim() || chatEnded}
              className="bg-primary hover:bg-primary/90 w-12 h-10 p-0"
              data-testid="button-send-message"
            >
              <Send size={16} />
            </Button>
          </form>
          
          {/* End chat button */}
          <Button 
            onClick={() => handleDecision(false)}
            disabled={updateMatchMutation.isPending}
            variant="outline"
            className="w-full text-red-600 border-red-600 hover:bg-red-50"
            data-testid="button-end-chat"
          >
            End Chat
          </Button>
        </footer>
      )}
    </div>
  );
}
