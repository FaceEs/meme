
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { Video } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, Meme } from '../types';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const API_BASE = 'https://your-replit-url.repl.co/api';

interface HomeScreenProps {
  currentUser: User | null;
  setCurrentUser: (user: User) => void;
}

export default function HomeScreen({ currentUser, setCurrentUser }: HomeScreenProps) {
  const [currentMemeIndex, setCurrentMemeIndex] = useState(0);
  const [reactedMemes, setReactedMemes] = useState<string[]>([]);
  const queryClient = useQueryClient();

  // Fetch memes
  const { data: memes = [], isLoading } = useQuery<Meme[]>({
    queryKey: ['/api/memes'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/memes`);
      if (!response.ok) throw new Error('Failed to fetch memes');
      return response.json();
    },
  });

  // React to meme mutation
  const reactMutation = useMutation({
    mutationFn: async ({ memeId, isLike }: { memeId: string; isLike: boolean }) => {
      const response = await fetch(`${API_BASE}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser!.id,
          memeId,
          isLike,
        }),
      });
      if (!response.ok) throw new Error('Failed to react to meme');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/memes'] });
    },
  });

  const handleReaction = (isLike: boolean) => {
    if (!currentUser) {
      Alert.alert('Ошибка', 'Пожалуйста, создайте профиль');
      return;
    }

    const currentMeme = availableMemes[0];
    if (!currentMeme) return;

    setReactedMemes(prev => [...prev, currentMeme.id]);
    reactMutation.mutate({ memeId: currentMeme.id, isLike });
  };

  const availableMemes = memes.filter(meme => !reactedMemes.includes(meme.id));
  const currentMeme = availableMemes[0];

  if (!currentUser) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Добро пожаловать в MemeDate!</Text>
        <Text style={styles.subtitle}>Создайте профиль, чтобы начать</Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF6B9D" />
        <Text style={styles.loadingText}>Загружаем мемы...</Text>
      </View>
    );
  }

  if (!currentMeme) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.noMemesText}>🎉 Вы просмотрели все мемы!</Text>
        <Text style={styles.subtitle}>Скоро добавим новые</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.memeContainer}>
        {currentMeme.videoUrl ? (
          <Video
            source={{ uri: currentMeme.videoUrl }}
            style={styles.media}
            useNativeControls
            resizeMode="contain"
            shouldPlay={false}
          />
        ) : (
          <Image
            source={{ uri: currentMeme.imageUrl }}
            style={styles.media}
            contentFit="contain"
          />
        )}
        
        <View style={styles.captionContainer}>
          <Text style={styles.caption}>{currentMeme.caption}</Text>
        </View>
      </View>

      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.button, styles.dislikeButton]}
          onPress={() => handleReaction(false)}
          disabled={reactMutation.isPending}
        >
          <Ionicons name="close" size={30} color="white" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.likeButton]}
          onPress={() => handleReaction(true)}
          disabled={reactMutation.isPending}
        >
          <Ionicons name="heart" size={30} color="white" />
        </TouchableOpacity>
      </View>

      <View style={styles.statsContainer}>
        <Text style={styles.statsText}>
          Осталось мемов: {availableMemes.length}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF6B9D',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  noMemesText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 10,
  },
  memeContainer: {
    flex: 1,
    margin: 15,
    backgroundColor: 'white',
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  media: {
    flex: 1,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
  },
  captionContainer: {
    padding: 15,
    backgroundColor: 'white',
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
  },
  caption: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    textAlign: 'center',
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 50,
    paddingBottom: 30,
    gap: 30,
  },
  button: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  dislikeButton: {
    backgroundColor: '#FF4458',
  },
  likeButton: {
    backgroundColor: '#42C767',
  },
  statsContainer: {
    paddingBottom: 10,
    alignItems: 'center',
  },
  statsText: {
    fontSize: 14,
    color: '#666',
  },
});
