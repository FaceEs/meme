import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { BottomNav } from "@/components/bottom-nav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, MessageCircle } from "lucide-react";
import { useLocation } from "wouter";
import type { User, Reaction, Match } from "@shared/schema";

interface ProfileProps {
  currentUser: User | null;
  setCurrentUser: (user: User) => void;
}

export default function Profile({ currentUser, setCurrentUser }: ProfileProps) {
  const [, setLocation] = useLocation();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: currentUser?.name || "",
    age: currentUser?.age.toString() || "",
    bio: currentUser?.bio || "",
    gender: currentUser?.gender || "",
    searchGoals: currentUser?.searchGoals ? JSON.parse(currentUser.searchGoals) : [],
    searchGender: currentUser?.searchGender || "any",
    searchAgeMin: currentUser?.searchAgeMin?.toString() || "18",
    searchAgeMax: currentUser?.searchAgeMax?.toString() || "99",
    searchDistanceKm: currentUser?.searchDistanceKm?.toString() || "50",
  });

  // Request geolocation on component mount and every minute
  useEffect(() => {
    const updateLocation = () => {
      if (navigator.geolocation && currentUser) {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            try {
              await fetch(`/api/users/${currentUser.id}/location`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  latitude: position.coords.latitude.toString(),
                  longitude: position.coords.longitude.toString(),
                }),
              });
            } catch (error) {
              console.error('Location update error:', error);
            }
          },
          (error) => {
            console.error('Geolocation error:', error);
          }
        );
      }
    };

    updateLocation();
    const interval = setInterval(updateLocation, 60000); // Every minute
    
    return () => clearInterval(interval);
  }, [currentUser]);

  // Fetch user reactions
  const { data: reactions } = useQuery<Reaction[]>({
    queryKey: ['/api/users', currentUser?.id, 'reactions'],
    enabled: !!currentUser,
  });

  // Fetch user matches
  const { data: matches } = useQuery<Match[]>({
    queryKey: ['/api/users', currentUser?.id, 'matches'],
    enabled: !!currentUser,
  });

  // Update user mutation
  const updateUserMutation = useMutation({
    mutationFn: async (userData: { name: string; age: number; bio: string }) => {
      const response = await fetch(`/api/users/${currentUser!.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      if (!response.ok) throw new Error('Failed to update user');
      return response.json();
    },
    onSuccess: (user: User) => {
      setCurrentUser(user);
      localStorage.setItem('memedate_user', JSON.stringify(user));
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
  });

  const handleSave = () => {
    const age = parseInt(editData.age);
    if (isNaN(age) || age < 18 || age > 100) {
      alert("Please enter a valid age between 18 and 100");
      return;
    }

    const searchAgeMin = parseInt(editData.searchAgeMin);
    const searchAgeMax = parseInt(editData.searchAgeMax);
    const searchDistanceKm = parseInt(editData.searchDistanceKm);

    if (isNaN(searchAgeMin) || isNaN(searchAgeMax) || isNaN(searchDistanceKm)) {
      alert("Please enter valid search preferences");
      return;
    }

    updateUserMutation.mutate({
      name: editData.name,
      age,
      bio: editData.bio,
      gender: editData.gender,
      searchGoals: JSON.stringify(editData.searchGoals),
      searchGender: editData.searchGender,
      searchAgeMin,
      searchAgeMax,
      searchDistanceKm,
    });
  };

  const handleCancel = () => {
    setEditData({
      name: currentUser?.name || "",
      age: currentUser?.age.toString() || "",
      bio: currentUser?.bio || "",
      gender: currentUser?.gender || "",
      searchGoals: currentUser?.searchGoals ? JSON.parse(currentUser.searchGoals) : [],
      searchGender: currentUser?.searchGender || "any",
      searchAgeMin: currentUser?.searchAgeMin?.toString() || "18",
      searchAgeMax: currentUser?.searchAgeMax?.toString() || "99",
      searchDistanceKm: currentUser?.searchDistanceKm?.toString() || "50",
    });
    setIsEditing(false);
  };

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
            <p className="text-gray-600">Please create a profile first!</p>
            <Button onClick={() => setLocation("/")} className="mt-4">
              Go to Home
            </Button>
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  const stats = {
    likes: reactions?.filter(r => r.isLike).length || 0,
    passes: reactions?.filter(r => !r.isLike).length || 0,
    matches: matches?.length || 0,
    totalReactions: reactions?.length || 0,
  };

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

      <main className="pb-20 p-4">
        <Card className="shadow-lg overflow-hidden">
          {/* Profile Header */}
          <div className="bg-gradient-to-r from-primary to-accent p-6 text-white text-center">
            <div className="w-24 h-24 rounded-full overflow-hidden mx-auto mb-4 border-4 border-white bg-white/20">
              <div className="w-full h-full bg-gradient-to-br from-white/20 to-white/10 flex items-center justify-center text-4xl">
                👤
              </div>
            </div>
            
            {isEditing ? (
              <div className="space-y-2">
                <Input
                  value={editData.name}
                  onChange={(e) => setEditData(prev => ({ ...prev, name: e.target.value }))}
                  className="text-center text-xl font-bold bg-white/20 border-white/30 text-white placeholder:text-white/70"
                  placeholder="Your name"
                  data-testid="input-edit-name"
                />
                <Input
                  type="number"
                  value={editData.age}
                  onChange={(e) => setEditData(prev => ({ ...prev, age: e.target.value }))}
                  className="text-center bg-white/20 border-white/30 text-white placeholder:text-white/70"
                  placeholder="Your age"
                  data-testid="input-edit-age"
                />
              </div>
            ) : (
              <>
                <h2 className="text-xl font-bold" data-testid="profile-name">{currentUser.name}, {currentUser.age}</h2>
                <p className="text-sm opacity-90">Meme enthusiast & love seeker</p>
              </>
            )}
          </div>

          {/* Profile Content */}
          <CardContent className="p-6">
            {/* Profile Stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary" data-testid="stats-likes">{stats.likes}</div>
                <div className="text-xs text-gray-500">Likes Given</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-success" data-testid="stats-matches">{stats.matches}</div>
                <div className="text-xs text-gray-500">Matches</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-secondary" data-testid="stats-total">{stats.totalReactions}</div>
                <div className="text-xs text-gray-500">Total Memes</div>
              </div>
            </div>

            {/* Bio Section */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">About me</label>
                {isEditing ? (
                  <Textarea
                    value={editData.bio}
                    onChange={(e) => setEditData(prev => ({ ...prev, bio: e.target.value }))}
                    rows={3}
                    className="w-full"
                    placeholder="Tell others about yourself..."
                    data-testid="input-edit-bio"
                  />
                ) : (
                  <div className="w-full border border-gray-200 rounded-lg p-3 text-sm bg-gray-50" data-testid="profile-bio">
                    {currentUser.bio || "No bio yet"}
                  </div>
                )}
              </div>

              {/* Gender Selection */}
              {isEditing && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Пол</label>
                  <select
                    value={editData.gender}
                    onChange={(e) => setEditData(prev => ({ ...prev, gender: e.target.value }))}
                    className="w-full border border-gray-300 rounded-md p-2"
                  >
                    <option value="">Не указан</option>
                    <option value="male">Мужской</option>
                    <option value="female">Женский</option>
                    <option value="other">Другой</option>
                  </select>
                </div>
              )}

              {/* Search Preferences */}
              {isEditing && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Цели поиска</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: 'dating', label: 'Свидание' },
                        { value: 'relationship', label: 'Отношения' },
                        { value: 'friendship', label: 'Дружба' },
                        { value: 'chat', label: 'Пообщаться' }
                      ].map(goal => (
                        <label key={goal.value} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={editData.searchGoals.includes(goal.value)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setEditData(prev => ({
                                  ...prev,
                                  searchGoals: [...prev.searchGoals, goal.value]
                                }));
                              } else {
                                setEditData(prev => ({
                                  ...prev,
                                  searchGoals: prev.searchGoals.filter(g => g !== goal.value)
                                }));
                              }
                            }}
                            className="rounded"
                          />
                          <span className="text-sm">{goal.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Ищу</label>
                    <select
                      value={editData.searchGender}
                      onChange={(e) => setEditData(prev => ({ ...prev, searchGender: e.target.value }))}
                      className="w-full border border-gray-300 rounded-md p-2"
                    >
                      <option value="any">Любой пол</option>
                      <option value="male">Мужчин</option>
                      <option value="female">Женщин</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Возраст от</label>
                      <Input
                        type="number"
                        value={editData.searchAgeMin}
                        onChange={(e) => setEditData(prev => ({ ...prev, searchAgeMin: e.target.value }))}
                        min="18"
                        max="99"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">до</label>
                      <Input
                        type="number"
                        value={editData.searchAgeMax}
                        onChange={(e) => setEditData(prev => ({ ...prev, searchAgeMax: e.target.value }))}
                        min="18"
                        max="99"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Расстояние (км)</label>
                    <Input
                      type="number"
                      value={editData.searchDistanceKm}
                      onChange={(e) => setEditData(prev => ({ ...prev, searchDistanceKm: e.target.value }))}
                      min="1"
                      max="1000"
                    />
                  </div>
                </>
              )}
            </div>

              {/* Action Buttons */}
              <div className="flex space-x-2">
                {isEditing ? (
                  <>
                    <Button 
                      onClick={handleSave}
                      disabled={updateUserMutation.isPending}
                      className="flex-1"
                      data-testid="button-save-profile"
                    >
                      {updateUserMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={handleCancel}
                      className="flex-1"
                      data-testid="button-cancel-edit"
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button 
                    onClick={() => setIsEditing(true)}
                    className="w-full"
                    data-testid="button-edit-profile"
                  >
                    Edit Profile
                  </Button>
                )}
              </div>

              {/* Interests Tags (Static for now) */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Interests</label>
                <div className="flex flex-wrap gap-2">
                  <span className="bg-accent text-gray-800 px-3 py-1 rounded-full text-sm">Memes</span>
                  <span className="bg-secondary text-white px-3 py-1 rounded-full text-sm">Humor</span>
                  <span className="bg-success text-gray-800 px-3 py-1 rounded-full text-sm">Dating</span>
                  <span className="bg-primary text-white px-3 py-1 rounded-full text-sm">Fun</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <BottomNav />
    </div>
  );
}
