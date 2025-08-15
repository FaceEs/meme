import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { BottomNav } from "@/components/bottom-nav";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, MessageCircle, Clock } from "lucide-react";
import { Link, useLocation } from "wouter";
import { MatchFinder } from "@/components/match-finder";
import { useWebSocket } from "@/hooks/use-websocket";
import type { User, Match, Meme } from "@shared/schema";

interface MatchesProps {
  currentUser: User | null;
}

interface MatchWithDetails extends Match {
  partner?: User;
  meme?: Meme;
}

export default function Matches({ currentUser }: MatchesProps) {
  const [, setLocation] = useLocation();
  const [showMatchFinder, setShowMatchFinder] = useState(false);
  const { lastMessage } = useWebSocket(currentUser?.id);

  // Listen for match found notifications
  useEffect(() => {
    if (lastMessage?.type === 'match_found') {
      // Redirect to chat immediately
      setLocation(`/chat/${lastMessage.match.id}`);
    }
  }, [lastMessage, setLocation]);

  // Fetch user matches
  const { data: matches, isLoading } = useQuery<Match[]>({
    queryKey: ['/api/users', currentUser?.id, 'matches'],
    enabled: !!currentUser,
  });

  const handleMatchFound = (match: Match, partner: User) => {
    // Navigate to chat when both users accept
    setLocation(`/chat/${match.id}`);
  };

  if (showMatchFinder) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <header className="bg-gradient-to-r from-primary to-accent p-4 text-white">
          <div className="flex items-center justify-between">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setShowMatchFinder(false)}
              className="text-white hover:bg-white/20"
              data-testid="button-back-to-matches"
            >
              ← Назад
            </Button>
            <h1 className="text-xl font-bold">Поиск матча</h1>
            <div></div>
          </div>
        </header>
        <MatchFinder 
          currentUser={currentUser} 
          onMatchFound={handleMatchFound}
        />
        <BottomNav />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <header className="bg-gradient-to-r from-primary to-accent p-4 text-white">
          <div className="flex items-center justify-center space-x-2">
            <Heart className="text-2xl animate-pulse-fast" size={24} />
            <h1 className="text-xl font-bold">MemeDate</h1>
          </div>
        </header>
        <main className="p-4 flex items-center justify-center h-96">
          <div className="text-center">
            <p className="text-gray-600">Войдите чтобы найти матчи!</p>
            <Button onClick={() => setLocation("/")} className="mt-4">
              На главную
            </Button>
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <header className="bg-gradient-to-r from-primary to-accent p-4 text-white">
          <div className="flex items-center justify-center space-x-2">
            <Heart className="text-2xl animate-pulse-fast" size={24} />
            <h1 className="text-xl font-bold">Matches</h1>
          </div>
        </header>
        <main className="pb-20 flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-pulse-fast text-4xl mb-4">💕</div>
            <p className="text-gray-600">Загрузка матчей...</p>
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted': return 'text-success';
      case 'rejected': return 'text-destructive';
      default: return 'text-accent';
    }
  };

  const getStatusEmoji = (status: string) => {
    switch (status) {
      case 'accepted': return '✅';
      case 'rejected': return '❌';
      default: return '⏳';
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen relative overflow-hidden">
      <header className="bg-gradient-to-r from-primary to-accent p-4 text-white">
        <div className="flex items-center justify-center space-x-2">
          <Heart className="text-2xl animate-pulse-fast" size={24} />
          <h1 className="text-xl font-bold">Your Matches</h1>
        </div>
      </header>

      <main className="pb-20 p-4">
        <div className="mb-6">
          <Card className="shadow-lg">
            <CardContent className="p-6 text-center">
              <h2 className="text-xl font-semibold mb-4">Найти пару</h2>
              <p className="text-gray-600 mb-4">
                Найдите кого-то кто сейчас онлайн и тоже ищет пару!
              </p>
              <Button 
                onClick={() => setShowMatchFinder(true)}
                size="lg"
                className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
                data-testid="button-find-match"
              >
                <Heart className="w-5 h-5 mr-2" />
                Найти пару
              </Button>
            </CardContent>
          </Card>
        </div>

        {!matches || matches.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">💔</div>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">Пока нет матчей</h2>
            <p className="text-gray-600 mb-6">
              Нажмите "Найти пару" выше, чтобы найти кого-то онлайн!
            </p>
            <Link href="/">
              <Button variant="outline" data-testid="button-back-to-memes">
                К мемам 🔥
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-center mb-6">
              <h2 className="text-lg font-semibold text-gray-700">
                You have {matches.length} match{matches.length !== 1 ? 'es' : ''}! 🎉
              </h2>
              <p className="text-sm text-gray-600">
                Connect with people who love the same memes
              </p>
            </div>

            {matches.map((match) => (
              <Card key={match.id} className="shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-4">
                    {/* Partner Avatar */}
                    <div className="w-16 h-16 rounded-full overflow-hidden bg-gradient-to-br from-gray-200 to-gray-400 flex items-center justify-center text-2xl">
                      👤
                    </div>

                    {/* Match Info */}
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="font-semibold text-gray-800" data-testid={`match-info-${match.id}`}>
                          Match #{match.id.slice(0, 8)}
                        </h3>
                        <span className={`text-sm ${getStatusColor(match.status!)}`}>
                          {getStatusEmoji(match.status!)}
                        </span>
                      </div>
                      
                      <p className="text-sm text-gray-600 mb-2">
                        You both loved the same meme! 😄
                      </p>

                      <div className="flex items-center text-xs text-gray-500 space-x-3">
                        <div className="flex items-center space-x-1">
                          <Clock size={12} />
                          <span>
                            {new Date(match.createdAt!).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <span className="font-medium capitalize">{match.status}</span>
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="flex flex-col space-y-2">
                      <Link href={`/chat/${match.id}`}>
                        <Button 
                          size="sm" 
                          className="bg-secondary hover:bg-secondary/90"
                          data-testid={`button-chat-${match.id}`}
                        >
                          <MessageCircle size={16} className="mr-1" />
                          Chat
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Back to swiping */}
            <div className="text-center pt-8">
              <p className="text-gray-600 mb-4">Want more matches?</p>
              <Link href="/">
                <Button variant="outline" data-testid="button-continue-swiping">
                  Continue Swiping 🔥
                </Button>
              </Link>
            </div>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
