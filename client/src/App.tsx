import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useState, useEffect } from "react";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Profile from "@/pages/profile";
import Matches from "@/pages/matches";
import Chat from "@/pages/chat";
import type { User } from "@shared/schema";

function Router() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    // Check for existing user in localStorage or create new one
    const existingUser = localStorage.getItem('memedate_user');
    if (existingUser) {
      setCurrentUser(JSON.parse(existingUser));
    }
  }, []);

  return (
    <Switch>
      <Route path="/" component={() => <Home currentUser={currentUser} setCurrentUser={setCurrentUser} />} />
      <Route path="/profile" component={() => <Profile currentUser={currentUser} setCurrentUser={setCurrentUser} />} />
      <Route path="/matches" component={() => <Matches currentUser={currentUser} />} />
      <Route path="/chat/:matchId" component={({ params }) => <Chat currentUser={currentUser} matchId={params.matchId} />} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
