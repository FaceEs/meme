import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useWebSocket } from "@/hooks/use-websocket";
import { BottomNav } from "@/components/bottom-nav";
import { MemeCard } from "@/components/meme-card";
import { MatchModal } from "@/components/match-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Heart, MessageCircle } from "lucide-react";
import { useLocation } from "wouter";
import type { User, Meme, Match } from "@shared/schema";

interface HomeProps {
  currentUser: User | null;
  setCurrentUser: (user: User) => void;
}

export default function Home({ currentUser, setCurrentUser }: HomeProps) {
  const [, setLocation] = useLocation();
  const [showMatch, setShowMatch] = useState(false);
  const [currentMatch, setCurrentMatch] = useState<Match | null>(null);
  const [matchedPartner, setMatchedPartner] = useState<User | null>(null);
  const [reactedMemes, setReactedMemes] = useState<string[]>([]);
  const [currentMemeKey, setCurrentMemeKey] = useState(0);
  const [profileData, setProfileData] = useState({
    name: "",
    age: "",
    bio: ""
  });

  const { lastMessage } = useWebSocket(currentUser?.id);

  // Listen for match notifications
  useEffect(() => {
    if (lastMessage?.type === 'match') {
      setCurrentMatch(lastMessage.match);
      setMatchedPartner(lastMessage.partner || null);
      setShowMatch(true);
    }
  }, [lastMessage]);

  // Fetch user reactions first
  const { data: userReactions } = useQuery<any[]>({
    queryKey: ['/api/users', currentUser?.id, 'reactions'],
    enabled: !!currentUser,
  });

  // Update reacted memes when reactions load
  useEffect(() => {
    if (userReactions && Array.isArray(userReactions)) {
      setReactedMemes(userReactions.map((r: any) => r.memeId));
    }
  }, [userReactions]);

  // Fetch random meme
  const { data: currentMeme, isLoading: memeLoading, refetch: fetchNextMeme } = useQuery<Meme>({
    queryKey: ['/api/memes/random', currentMemeKey],
    queryFn: async () => {
      const excludeIds = reactedMemes.join(',');
      const url = excludeIds 
        ? `/api/memes/random?excludeIds=${excludeIds}`
        : '/api/memes/random';
      
      const response = await fetch(url);
      if (!response.ok) {
        if (response.status === 404) {
          // No more memes - reset reactions to start over
          setReactedMemes([]);
          setCurrentMemeKey(prev => prev + 1);
          const resetResponse = await fetch('/api/memes/random');
          if (!resetResponse.ok) throw new Error('No memes available');
          return resetResponse.json();
        }
        throw new Error('Failed to fetch meme');
      }
      return response.json();
    },
    enabled: !!currentUser,
  });

  // Create user mutation
  const createUserMutation = useMutation({
    mutationFn: async (userData: { name: string; age: number; bio: string }) => {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      if (!response.ok) throw new Error('Failed to create user');
      return response.json();
    },
    onSuccess: (user: User) => {
      setCurrentUser(user);
      localStorage.setItem('memedate_user', JSON.stringify(user));
    },
  });

  // Reaction mutation
  const reactionMutation = useMutation({
    mutationFn: async ({ memeId, isLike }: { memeId: string; isLike: boolean }) => {
      const response = await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser!.id,
          memeId,
          isLike,
        }),
      });
      if (!response.ok) throw new Error('Failed to save reaction');
      return response.json();
    },
    onSuccess: (data) => {
      if (data.match) {
        // Handle match immediately - get partner info
        const partnerId = data.match.user1Id === currentUser!.id ? data.match.user2Id : data.match.user1Id;
        fetch(`/api/users/${partnerId}`)
          .then(res => res.json())
          .then(partner => {
            setCurrentMatch(data.match);
            setMatchedPartner(partner);
            setShowMatch(true);
          });
      }
      // Add to reacted memes and fetch next
      if (currentMeme) {
        setReactedMemes(prev => [...prev, currentMeme.id]);
        setCurrentMemeKey(prev => prev + 1);
        queryClient.invalidateQueries({ queryKey: ['/api/users', currentUser?.id, 'reactions'] });
      }
    },
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const age = parseInt(profileData.age);
    if (isNaN(age) || age < 18 || age > 100) {
      alert("Please enter a valid age between 18 and 100");
      return;
    }
    
    createUserMutation.mutate({
      name: profileData.name,
      age,
      bio: profileData.bio || "Meme enthusiast looking for love! 😄",
    });
  };

  const handleReaction = (isLike: boolean) => {
    if (!currentMeme || !currentUser) return;
    reactionMutation.mutate({ memeId: currentMeme.id, isLike });
  };

  const handleStartChat = () => {
    setShowMatch(false);
    if (currentMatch) {
      setLocation(`/chat/${currentMatch.id}`);
    }
  };

  // Show profile setup if no user
  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <header className="bg-gradient-to-r from-primary to-accent p-4 text-white">
          <div className="flex items-center justify-center space-x-2">
            <Heart className="text-2xl animate-pulse-fast" size={24} />
            <h1 className="text-xl font-bold">MemeDate</h1>
          </div>
        </header>

        <main className="p-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-center">Welcome to MemeDate! 💕</CardTitle>
              <p className="text-center text-gray-600">Let's set up your profile to find your meme soulmate!</p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Name</label>
                  <Input
                    type="text"
                    required
                    value={profileData.name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Your name"
                    data-testid="input-name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Age</label>
                  <Input
                    type="number"
                    required
                    min="18"
                    max="100"
                    value={profileData.age}
                    onChange={(e) => setProfileData(prev => ({ ...prev, age: e.target.value }))}
                    placeholder="Your age"
                    data-testid="input-age"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Bio (Optional)</label>
                  <Textarea
                    value={profileData.bio}
                    onChange={(e) => setProfileData(prev => ({ ...prev, bio: e.target.value }))}
                    placeholder="Tell us about yourself..."
                    rows={3}
                    data-testid="input-bio"
                  />
                </div>
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={createUserMutation.isPending}
                  data-testid="button-create-profile"
                >
                  {createUserMutation.isPending ? "Creating Profile..." : "Start Swiping! 🔥"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  // Show loading if no meme available
  if (memeLoading || !currentMeme) {
    return (
      <div className="max-w-md mx-auto bg-white min-h-screen">
        <header className="bg-gradient-to-r from-primary to-accent p-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Heart className="text-2xl animate-pulse-fast" size={24} />
              <h1 className="text-xl font-bold">MemeDate</h1>
            </div>
            <div className="flex space-x-3">
              <button className="text-white hover:text-accent transition-colors">
                <MessageCircle size={20} />
              </button>
            </div>
          </div>
        </header>

        <main className="pb-20 flex items-center justify-center h-96">
          <div className="text-center">
            <div className="animate-pulse-fast text-4xl mb-4">🎭</div>
            <p className="text-gray-600">Loading memes...</p>
          </div>
        </main>

        <BottomNav />
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen relative overflow-hidden">
      <header className="bg-gradient-to-r from-primary to-accent p-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Heart className="text-2xl animate-pulse-fast" size={24} />
            <h1 className="text-xl font-bold">MemeDate</h1>
          </div>
          <div className="flex space-x-3">
            <button 
              className="text-white hover:text-accent transition-colors"
              onClick={() => setLocation("/matches")}
              data-testid="header-matches"
            >
              <MessageCircle size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="pb-20">
        <MemeCard
          meme={currentMeme}
          onReaction={handleReaction}
          isLoading={reactionMutation.isPending}
        />
      </main>

      <MatchModal
        isOpen={showMatch}
        match={currentMatch}
        partner={matchedPartner}
        onStartChat={handleStartChat}
        onClose={() => setShowMatch(false)}
      />

      <BottomNav />
    </div>
  );
}
