import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, Users, Clock } from "lucide-react";
import type { User, Match } from "@shared/schema";

interface MatchFinderProps {
  currentUser: User | null;
  onMatchFound: (match: Match, partner: User) => void;
}

export function MatchFinder({ currentUser, onMatchFound }: MatchFinderProps) {
  const [isSearching, setIsSearching] = useState(false);
  const [foundMatch, setFoundMatch] = useState<{ match: Match; partner: User } | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(30);

  const startSearch = async () => {
    if (!currentUser) return;
    
    setIsSearching(true);
    
    try {
      const response = await fetch('/api/matches/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id }),
      });
      
      const result = await response.json();
      
      if (result.success && result.match && result.partner) {
        // Match found! Show success message and redirect to chat
        setFoundMatch({ match: result.match, partner: result.partner });
        setIsSearching(false);
        
        // Auto redirect to chat after 2 seconds
        setTimeout(() => {
          onMatchFound(result.match, result.partner);
        }, 2000);
      } else {
        // No match found
        setIsSearching(false);
      }
    } catch (error) {
      console.error('Search failed:', error);
      setIsSearching(false);
    }
  };

  const handleAccept = async () => {
    if (!foundMatch || !currentUser) return;
    
    try {
      const response = await fetch(`/api/matches/${foundMatch.match.id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id }),
      });
      
      const result = await response.json();
      
      if (result.success) {
        if (result.chatStarted) {
          // Both users accepted, start chat
          onMatchFound(foundMatch.match, foundMatch.partner);
        }
        // Wait for the other user to accept
      }
    } catch (error) {
      console.error('Accept failed:', error);
    }
  };

  const handleDecline = async () => {
    if (!foundMatch || !currentUser) return;
    
    try {
      await fetch(`/api/matches/${foundMatch.match.id}/decline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id }),
      });
    } catch (error) {
      console.error('Decline failed:', error);
    }
    
    setFoundMatch(null);
    setIsSearching(false);
    setTimeRemaining(30);
  };

  if (foundMatch) {
    return (
      <div className="p-6 max-w-md mx-auto">
        <Card className="bg-white shadow-lg">
          <CardContent className="p-6 text-center">
            <div className="mb-6">
              <div className="text-6xl mb-4 animate-bounce">🎉</div>
              <h2 className="text-2xl font-bold text-green-600 mb-2">Найдена пара!</h2>
              <p className="text-gray-600">Переходим в чат...</p>
            </div>

            {/* Partner Avatar */}
            <div className="mb-6">
              <div className="w-32 h-32 mx-auto rounded-full bg-gradient-to-br from-pink-400 to-purple-600 flex items-center justify-center text-white text-4xl font-bold">
                {foundMatch.partner.name.charAt(0).toUpperCase()}
              </div>
              
              <div className="mt-4">
                <h3 className="text-xl font-semibold">{foundMatch.partner.name}</h3>
                <p className="text-gray-600">{foundMatch.partner.age} лет</p>
              </div>
            </div>

            <div className="text-center">
              <div className="w-8 h-8 mx-auto border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-sm text-gray-500">Подключаемся к чату...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isSearching) {
    return (
      <div className="p-6 max-w-md mx-auto text-center">
        <Card className="bg-white shadow-lg">
          <CardContent className="p-6">
            <div className="mb-6">
              <div className="w-16 h-16 mx-auto mb-4 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <h2 className="text-xl font-semibold mb-2">Поиск матча...</h2>
              <p className="text-gray-600">Ищем кого-то с похожим чувством юмора</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-md mx-auto text-center">
      <Card className="bg-white shadow-lg">
        <CardContent className="p-6">
          <div className="mb-6">
            <Users className="w-16 h-16 mx-auto text-primary mb-4" />
            <h2 className="text-xl font-semibold mb-2">Найти матч</h2>
            <p className="text-gray-600">Найдите кого-то кто разделяет ваш юмор!</p>
          </div>

          <Button 
            onClick={startSearch}
            size="lg"
            className="w-full"
            data-testid="button-start-search"
          >
            <Heart className="w-5 h-5 mr-2" />
            Поиск матча
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}