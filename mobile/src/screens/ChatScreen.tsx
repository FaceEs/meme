
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Message, User } from '../types';

const API_BASE = 'https://your-replit-url.repl.co/api';

interface ChatScreenProps {
  route: any;
  navigation: any;
  currentUser: User | null;
}

export default function ChatScreen({ route, navigation, currentUser }: ChatScreenProps) {
  const { matchId } = route.params;
  const [message, setMessage] = useState('');
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes
  const flatListRef = useRef<FlatList>(null);
  const queryClient = useQueryClient();

  // Fetch chat session
  const { data: chatSession } = useQuery({
    queryKey: ['/api/matches', matchId, 'chat'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/matches/${matchId}/chat`);
      if (!response.ok) throw new Error('Failed to fetch chat session');
      return response.json();
    },
    enabled: !!matchId,
  });

  // Fetch messages
  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ['/api/chat', chatSession?.id, 'messages'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/chat/${chatSession!.id}/messages`);
      if (!response.ok) throw new Error('Failed to fetch messages');
      return response.json();
    },
    enabled: !!chatSession?.id,
    refetchInterval: 1000, // Refresh every second
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await fetch(`${API_BASE}/chat/${chatSession!.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: currentUser!.id,
          content,
        }),
      });
      if (!response.ok) throw new Error('Failed to send message');
      return response.json();
    },
    onSuccess: () => {
      setMessage('');
      queryClient.invalidateQueries({ 
        queryKey: ['/api/chat', chatSession?.id, 'messages'] 
      });
    },
  });

  // Timer countdown
  useEffect(() => {
    if (!chatSession) return;

    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          // Show decision dialog
          Alert.alert(
            '⏰ Время вышло!',
            'Решите, хотите ли вы продолжить общение',
            [
              {
                text: 'Не подходит',
                onPress: () => handleDecision(false),
                style: 'cancel',
              },
              {
                text: 'Давайте дружить!',
                onPress: () => handleDecision(true),
              },
            ]
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [chatSession]);

  const handleDecision = (accepted: boolean) => {
    // Handle match decision
    Alert.alert(
      accepted ? '💕 Отлично!' : '😔 Жаль',
      accepted 
        ? 'Вы решили продолжить общение!' 
        : 'Может быть, в следующий раз повезет больше',
      [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]
    );
  };

  const handleSendMessage = () => {
    if (!message.trim() || !chatSession || !currentUser) return;
    sendMessageMutation.mutate(message.trim());
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isOwnMessage = item.senderId === currentUser?.id;
    
    return (
      <View style={[
        styles.messageContainer,
        isOwnMessage ? styles.ownMessage : styles.otherMessage
      ]}>
        <Text style={[
          styles.messageText,
          isOwnMessage ? styles.ownMessageText : styles.otherMessageText
        ]}>
          {item.content}
        </Text>
        <Text style={styles.messageTime}>
          {new Date(item.createdAt!).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Text>
      </View>
    );
  };

  if (!chatSession) {
    return (
      <View style={styles.centerContainer}>
        <Text>Загрузка чата...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={24} color="white" />
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={20} color="#FF6B9D" />
          </View>
          <Text style={styles.headerName}>Анонимный собеседник</Text>
        </View>
        
        <TouchableOpacity onPress={() => handleDecision(true)}>
          <Ionicons name="heart" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Timer */}
      <View style={styles.timerContainer}>
        <Text style={styles.timerText}>⏰ {formatTime(timeLeft)}</Text>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        style={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
      />

      {/* Input */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={message}
          onChangeText={setMessage}
          placeholder="Напишите сообщение..."
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            !message.trim() && styles.sendButtonDisabled
          ]}
          onPress={handleSendMessage}
          disabled={!message.trim() || sendMessageMutation.isPending}
        >
          <Ionicons 
            name="send" 
            size={20} 
            color={message.trim() ? 'white' : '#ccc'} 
          />
        </TouchableOpacity>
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
  },
  header: {
    backgroundColor: '#FF6B9D',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    paddingTop: 40, // Account for status bar
  },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerName: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  timerContainer: {
    backgroundColor: 'white',
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  timerText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B9D',
  },
  messagesList: {
    flex: 1,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  messageContainer: {
    maxWidth: '80%',
    marginVertical: 5,
    padding: 10,
    borderRadius: 15,
  },
  ownMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#FF6B9D',
  },
  otherMessage: {
    alignSelf: 'flex-start',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#eee',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  ownMessageText: {
    color: 'white',
  },
  otherMessageText: {
    color: '#333',
  },
  messageTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 15,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
    maxHeight: 100,
    fontSize: 16,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FF6B9D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#f0f0f0',
  },
});
