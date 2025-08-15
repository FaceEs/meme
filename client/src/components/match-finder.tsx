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
      
      if (result.match && result.partner) {
        setFoundMatch(result);
        setTimeRemaining(30);
        // Start 30-second countdown
        const timer = setInterval(() => {
          setTimeRemaining(prev => {
            if (prev <= 1) {
              clearInterval(timer);
              // Auto-decline if time runs out
              handleDecline();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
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
              <h2 className="text-2xl font-bold text-green-600 mb-2">Найден матч!</h2>
              <p className="text-gray-600">У вас есть 30 секунд чтобы принять решение</p>
            </div>

            {/* Partner Avatar */}
            <div className="relative mb-6">
              <div className="w-32 h-32 mx-auto rounded-full bg-gradient-to-br from-pink-400 to-purple-600 flex items-center justify-center text-white text-4xl font-bold relative overflow-hidden">
                {foundMatch.partner.name.charAt(0).toUpperCase()}
                
                {/* Countdown circle */}
                <svg 
                  className="absolute inset-0 w-full h-full transform -rotate-90" 
                  viewBox="0 0 100 100"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="48"
                    stroke={timeRemaining > 15 ? "#10B981" : timeRemaining > 5 ? "#F59E0B" : "#EF4444"}
                    strokeWidth="4"
                    fill="none"
                    strokeDasharray={`${(timeRemaining / 30) * 301.6} 301.6`}
                    className="transition-all duration-1000"
                  />
                </svg>
              </div>
              
              <div className="mt-2">
                <h3 className="text-xl font-semibold">{foundMatch.partner.name}</h3>
                <p className="text-gray-600">{foundMatch.partner.age} лет</p>
              </div>
            </div>

            {/* Timer */}
            <div className="flex items-center justify-center mb-6">
              <Clock className="w-5 h-5 text-gray-500 mr-2" />
              <span className="text-2xl font-mono font-bold text-gray-700">
                00:{timeRemaining.toString().padStart(2, '0')}
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center space-x-4">
              <Button 
                variant="outline" 
                size="lg"
                onClick={handleDecline}
                className="px-8"
                data-testid="button-decline-match"
              >
                Кринге
              </Button>
              <Button 
                size="lg"
                onClick={handleAccept}
                className="px-8 bg-green-500 hover:bg-green-600"
                data-testid="button-accept-match"
              >
                Начать чат
              </Button>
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