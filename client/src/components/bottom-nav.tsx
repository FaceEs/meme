import { Link, useLocation } from "wouter";
import { Heart, MessageCircle, User, Laugh } from "lucide-react";

export function BottomNav() {
  const [location] = useLocation();

  const isActive = (path: string) => {
    if (path === "/" && location === "/") return true;
    if (path !== "/" && location.startsWith(path)) return true;
    return false;
  };

  return (
    <nav className="fixed bottom-0 left-1/2 transform -translate-x-1/2 w-full max-w-md bg-white border-t border-gray-200 z-50">
      <div className="flex">
        <Link 
          href="/" 
          className="flex-1 py-4 text-center hover:bg-gray-50 transition-colors"
          data-testid="nav-memes"
        >
          <Laugh className={`mx-auto text-xl ${isActive("/") ? "text-primary" : "text-gray-400"}`} size={20} />
          <div className="text-xs text-gray-600 mt-1">Memes</div>
        </Link>
        <Link 
          href="/matches" 
          className="flex-1 py-4 text-center hover:bg-gray-50 transition-colors"
          data-testid="nav-matches"
        >
          <Heart className={`mx-auto text-xl ${isActive("/matches") ? "text-primary" : "text-gray-400"}`} size={20} />
          <div className="text-xs text-gray-600 mt-1">Matches</div>
        </Link>
        <Link 
          href="/profile" 
          className="flex-1 py-4 text-center hover:bg-gray-50 transition-colors"
          data-testid="nav-profile"
        >
          <User className={`mx-auto text-xl ${isActive("/profile") ? "text-primary" : "text-gray-400"}`} size={20} />
          <div className="text-xs text-gray-600 mt-1">Profile</div>
        </Link>
      </div>
    </nav>
  );
}
