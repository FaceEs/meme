import { useState } from "react";
import { Heart, X } from "lucide-react";
import type { Meme } from "@shared/schema";

interface MemeCardProps {
  meme: Meme;
  onReaction: (isLike: boolean) => void;
  isLoading?: boolean;
}

export function MemeCard({ meme, onReaction, isLoading }: MemeCardProps) {
  const [showReaction, setShowReaction] = useState<boolean | null>(null);

  const handleReaction = (isLike: boolean) => {
    setShowReaction(isLike);
    
    setTimeout(() => {
      setShowReaction(null);
      onReaction(isLike);
    }, 1000);
  };

  return (
    <div className="p-4">
      <div className="text-center mb-4">
        <h2 className="text-lg font-semibold text-gray-700">React to this meme!</h2>
        <p className="text-sm text-gray-500">Find someone who shares your humor 😄</p>
      </div>

      <div className="relative bg-white rounded-2xl shadow-xl overflow-hidden mb-6">
        <div className="aspect-square relative">
          {/* Media content */}
          {meme.videoUrl ? (
            <video 
              src={meme.videoUrl} 
              className="w-full h-full object-cover"
              controls
              data-testid="meme-video"
            />
          ) : meme.imageUrl ? (
            <img 
              src={meme.imageUrl} 
              alt="Meme content" 
              className="w-full h-full object-cover"
              data-testid="meme-image"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-200">
              <span className="text-gray-500">Нет медиа</span>
            </div>
          )}

          {/* Overlay reaction buttons */}
          <div className="absolute inset-0 flex">
            {/* Left side - Dislike */}
            <div 
              className="flex-1 flex items-center justify-center cursor-pointer opacity-0 hover:opacity-100 transition-opacity bg-gradient-to-r from-red-500/20 to-transparent"
              onClick={() => handleReaction(false)}
              data-testid="button-dislike-overlay"
            >
              <div className="bg-red-500 rounded-full p-4 transform hover:scale-110 transition-transform">
                <X className="h-8 w-8 text-white" />
              </div>
            </div>
            
            {/* Right side - Like */}
            <div 
              className="flex-1 flex items-center justify-center cursor-pointer opacity-0 hover:opacity-100 transition-opacity bg-gradient-to-l from-green-500/20 to-transparent"
              onClick={() => handleReaction(true)}
              data-testid="button-like-overlay"
            >
              <div className="bg-green-500 rounded-full p-4 transform hover:scale-110 transition-transform">
                <Heart className="h-8 w-8 text-white fill-white" />
              </div>
            </div>
          </div>
        </div>
        
        <div className="p-4 bg-white">
          <p className="text-sm font-medium text-center" data-testid="meme-caption">
            {meme.caption}
          </p>
        </div>

        {/* Reaction Overlay */}
        {showReaction !== null && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20">
            <div className="text-6xl animate-bounce-slow">
              {showReaction ? "❤️" : "👎"}
            </div>
          </div>
        )}
      </div>

      {/* Reaction Stats */}
      <div className="flex justify-center space-x-8 mb-6">
        <div className="text-center">
          <div className="text-primary text-2xl font-bold" data-testid="meme-likes">{meme.likes}</div>
          <div className="text-xs text-gray-500">Likes</div>
        </div>
        <div className="text-center">
          <div className="text-gray-400 text-2xl font-bold" data-testid="meme-dislikes">{meme.dislikes}</div>
          <div className="text-xs text-gray-500">Pass</div>
        </div>
      </div>

      {/* Debug info */}
      <div className="text-center mb-4">
        <p className="text-xs text-gray-400">ID: {meme.id.slice(0, 8)}</p>
        <p className="text-xs text-gray-500">💡 Тапните на картинку чтобы лайкнуть или дизлайкнуть!</p>
      </div>
    </div>
  );
}
