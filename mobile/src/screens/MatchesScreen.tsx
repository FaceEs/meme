
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation } from '@tanstack/react-query';
import { User, Match } from '../types';

const API_BASE = 'https://your-replit-url.repl.co/api';

interface MatchesScreenProps {
  currentUser: User | null;
  navigation: any;
}

export default function MatchesScreen({ currentUser, navigation }: MatchesScreenProps) {
  const [isSearching, setIsSearching] = useState(false);
  const [searchTimer, setSearchTimer] = useState<NodeJS.Timeout | null>(null);

  // Fetch user matches
  const { data: matches = [], isLoading } = useQuery<Match[]>({
    queryKey: ['/api/users', currentUser?.id, 'matches'],
    queryFn: async () => {
      if (!currentUser) return [];
      const response = await fetch(`${API_BASE}/users/${currentUser.id}/matches`);
      if (!response.ok) throw new Error('Failed to fetch matches');
      return response.json();
    },
    enabled: !!currentUser,
  });

  // Find match mutation
  const findMatchMutation = useMutation({
    mutationFn: async () => {
      if (!currentUser) throw new Error('No user');
      const response = await fetch(`${API_BASE}/matches/find`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id }),
      });
      if (!response.ok) throw new Error('Failed to find match');
      return response.json();
    },
    onSuccess: (data) => {
      setIsSearching(false);
      if (searchTimer) {
        clearTimeout(searchTimer);
        setSearchTimer(null);
      }

      if (data.match) {
        Alert.alert(
          '🎉 Найдена пара!',
          `Вы подключились с ${data.partner.name}!`,
          [
            {
              text: 'Начать чат',
              onPress: () => navigation.navigate('Chat', { matchId: data.match.id }),
            },
          ]
        );
      }
    },
    onError: () => {
      setIsSearching(false);
      if (searchTimer) {
        clearTimeout(searchTimer);
        setSearchTimer(null);
      }
    },
  });

  const handleFindMatch = () => {
    if (!currentUser) {
      Alert.alert('Ошибка', 'Пожалуйста, создайте профиль');
      return;
    }

    setIsSearching(true);
    findMatchMutation.mutate();

    // Set 1 minute timer
    const timer = setTimeout(() => {
      setIsSearching(false);
      Alert.alert(
        '🤔 Никого не нашли',
        'Пока не нашли никого с твоим мемо-вкусом. Лови мемчики!',
        [
          {
            text: 'К мемасикам',
            onPress: () => navigation.navigate('Home'),
          },
        ]
      );
    }, 60000); // 1 minute

    setSearchTimer(timer);
  };

  const handleStopSearch = () => {
    setIsSearching(false);
    if (searchTimer) {
      clearTimeout(searchTimer);
      setSearchTimer(null);
    }
  };

  const renderMatch = ({ item }: { item: Match }) => (
    <TouchableOpacity
      style={styles.matchItem}
      onPress={() => navigation.navigate('Chat', { matchId: item.id })}
    >
      <View style={styles.avatar}>
        <Ionicons name="person" size={24} color="#FF6B9D" />
      </View>
      <View style={styles.matchInfo}>
        <Text style={styles.matchName}>Match #{item.id.slice(0, 8)}</Text>
        <Text style={styles.matchStatus}>
          {item.status === 'accepted' ? 'Активный чат' : 'Ожидает подтверждения'}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#ccc" />
    </TouchableOpacity>
  );

  if (!currentUser) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.title}>Создайте профиль</Text>
        <Text style={styles.subtitle}>чтобы искать пары</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchSection}>
        <Text style={styles.sectionTitle}>Поиск пары</Text>
        
        {isSearching ? (
          <View style={styles.searchingContainer}>
            <ActivityIndicator size="large" color="#FF6B9D" />
            <Text style={styles.searchingText}>Ищем твою идеальную пару...</Text>
            <TouchableOpacity style={styles.stopButton} onPress={handleStopSearch}>
              <Text style={styles.stopButtonText}>Остановить поиск</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.findButton} onPress={handleFindMatch}>
            <Ionicons name="heart" size={24} color="white" />
            <Text style={styles.findButtonText}>Найти пару</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.matchesSection}>
        <Text style={styles.sectionTitle}>Ваши матчи</Text>
        
        {isLoading ? (
          <ActivityIndicator size="large" color="#FF6B9D" style={styles.loader} />
        ) : matches.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="heart-outline" size={50} color="#ccc" />
            <Text style={styles.emptyText}>Пока нет матчей</Text>
            <Text style={styles.emptySubtext}>Найдите свою первую пару!</Text>
          </View>
        ) : (
          <FlatList
            data={matches}
            renderItem={renderMatch}
            keyExtractor={(item) => item.id}
            style={styles.matchesList}
          />
        )}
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
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 5,
  },
  searchSection: {
    padding: 20,
    backgroundColor: 'white',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  findButton: {
    backgroundColor: '#FF6B9D',
    borderRadius: 25,
    paddingVertical: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  findButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  searchingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  searchingText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
    marginBottom: 20,
  },
  stopButton: {
    backgroundColor: '#ff4444',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  stopButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  matchesSection: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
  },
  matchesList: {
    flex: 1,
  },
  matchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    marginBottom: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffe6f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  matchInfo: {
    flex: 1,
  },
  matchName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  matchStatus: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '500',
    color: '#666',
    marginTop: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 5,
  },
  loader: {
    marginTop: 50,
  },
});
