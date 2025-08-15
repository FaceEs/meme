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
        <div className="aspect-square">
          <img 
            src={meme.imageUrl} 
            alt="Meme content" 
            className="w-full h-full object-cover"
            data-testid="meme-image"
          />
        </div>
        
        <div className="p-4 bg-white">
          <p className="text-sm font-medium text-center" data-testid="meme-caption">
            {meme.caption}
          </p>
        </div>

        {/* Reaction Overlay */}
        {showReaction !== null && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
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
        <p className="text-xs text-gray-500">💡 Лайкните мем, который уже лайкали тестовые пользователи для матча!</p>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center space-x-6">
        <button 
          className="w-16 h-16 bg-gray-300 rounded-full flex items-center justify-center text-gray-600 hover:bg-gray-400 transition-all shadow-lg disabled:opacity-50"
          onClick={() => handleReaction(false)}
          disabled={isLoading || showReaction !== null}
          data-testid="button-dislike"
        >
          <X size={24} />
        </button>
        <button 
          className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white hover:bg-opacity-90 transition-all shadow-lg disabled:opacity-50"
          onClick={() => handleReaction(true)}
          disabled={isLoading || showReaction !== null}
          data-testid="button-like"
        >
          <Heart size={24} />
        </button>
      </div>
    </div>
  );
}
