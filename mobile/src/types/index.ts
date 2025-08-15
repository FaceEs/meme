
export interface User {
  id: string;
  name: string;
  age: number;
  bio?: string;
  gender?: string;
  latitude?: string;
  longitude?: string;
  searchGoals?: string;
  searchGender?: string;
  searchAgeMin?: number;
  searchAgeMax?: number;
  searchDistanceKm?: number;
  createdAt?: string;
}

export interface Meme {
  id: string;
  imageUrl?: string;
  videoUrl?: string;
  caption: string;
  likes: number;
  dislikes: number;
  createdAt?: string;
}

export interface Match {
  id: string;
  user1Id: string;
  user2Id: string;
  status: string;
  user1Accepted: boolean;
  user2Accepted: boolean;
  expiresAt?: string;
  createdAt?: string;
}

export interface Message {
  id: string;
  chatSessionId: string;
  senderId: string;
  content: string;
  createdAt?: string;
}
