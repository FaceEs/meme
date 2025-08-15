import { useEffect } from "react";
import type { User, Match } from "@shared/schema";

interface MatchModalProps {
  isOpen: boolean;
  match: Match | null;
  partner: User | null;
  onStartChat: () => void;
  onClose: () => void;
}

export function MatchModal({ isOpen, match, partner, onStartChat, onClose }: MatchModalProps) {
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        onClose();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  if (!isOpen || !match || !partner) return null;

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-primary to-accent z-50 flex items-center justify-center" data-testid="match-modal">
      <div className="text-center text-white p-8">
        <div className="text-6xl mb-4 animate-bounce-slow">🎉</div>
        <h2 className="text-3xl font-bold mb-2">It's a Match!</h2>
        <p className="text-lg mb-6">You both love this meme!</p>
        
        {/* Matched Users */}
        <div className="flex justify-center items-center space-x-4 mb-8">
          {/* User Profile Picture */}
          <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-white bg-gray-300">
            <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-400 flex items-center justify-center text-2xl">
              👤
            </div>
          </div>
          <div className="text-accent text-3xl">❤️</div>
          {/* Match Profile Picture */}
          <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-white bg-gray-300">
            <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-400 flex items-center justify-center text-2xl">
              👤
            </div>
          </div>
        </div>

        <div className="text-center mb-6">
          <h3 className="text-xl font-semibold" data-testid="partner-name">{partner.name}, {partner.age}</h3>
          <p className="text-sm opacity-90">You have 10 minutes to chat!</p>
        </div>

        <button 
          className="bg-white text-primary px-8 py-3 rounded-full font-semibold hover:bg-accent hover:text-white transition-all" 
          onClick={onStartChat}
          data-testid="button-start-chat"
        >
          Start Chat
        </button>
      </div>
    </div>
  );
}
