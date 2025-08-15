
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User } from '../types';

const API_BASE = 'https://your-replit-url.repl.co/api';

interface ProfileScreenProps {
  currentUser: User | null;
  setCurrentUser: (user: User) => void;
}

export default function ProfileScreen({ currentUser, setCurrentUser }: ProfileScreenProps) {
  const [isEditing, setIsEditing] = useState(!currentUser);
  const [formData, setFormData] = useState({
    name: currentUser?.name || '',
    age: currentUser?.age?.toString() || '',
    bio: currentUser?.bio || '',
    gender: currentUser?.gender || '',
    searchGoals: currentUser?.searchGoals ? JSON.parse(currentUser.searchGoals) : [],
    searchGender: currentUser?.searchGender || 'any',
    searchAgeMin: currentUser?.searchAgeMin?.toString() || '18',
    searchAgeMax: currentUser?.searchAgeMax?.toString() || '99',
    searchDistanceKm: currentUser?.searchDistanceKm?.toString() || '50',
  });

  const queryClient = useQueryClient();

  // Create/Update user mutation
  const saveUserMutation = useMutation({
    mutationFn: async (userData: any) => {
      const method = currentUser ? 'PUT' : 'POST';
      const url = currentUser 
        ? `${API_BASE}/users/${currentUser.id}`
        : `${API_BASE}/users`;

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
      
      if (!response.ok) throw new Error('Failed to save user');
      return response.json();
    },
    onSuccess: (user: User) => {
      setCurrentUser(user);
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      Alert.alert('Успех', 'Профиль сохранен!');
    },
    onError: (error) => {
      Alert.alert('Ошибка', 'Не удалось сохранить профиль');
    },
  });

  const handleSave = () => {
    if (!formData.name.trim()) {
      Alert.alert('Ошибка', 'Введите имя');
      return;
    }

    const age = parseInt(formData.age);
    if (isNaN(age) || age < 18 || age > 100) {
      Alert.alert('Ошибка', 'Введите корректный возраст (18-100)');
      return;
    }

    const searchAgeMin = parseInt(formData.searchAgeMin);
    const searchAgeMax = parseInt(formData.searchAgeMax);
    const searchDistanceKm = parseInt(formData.searchDistanceKm);

    if (isNaN(searchAgeMin) || isNaN(searchAgeMax) || isNaN(searchDistanceKm)) {
      Alert.alert('Ошибка', 'Проверьте настройки поиска');
      return;
    }

    saveUserMutation.mutate({
      name: formData.name,
      age,
      bio: formData.bio,
      gender: formData.gender,
      searchGoals: JSON.stringify(formData.searchGoals),
      searchGender: formData.searchGender,
      searchAgeMin,
      searchAgeMax,
      searchDistanceKm,
    });
  };

  const toggleSearchGoal = (goal: string) => {
    setFormData(prev => ({
      ...prev,
      searchGoals: prev.searchGoals.includes(goal)
        ? prev.searchGoals.filter((g: string) => g !== goal)
        : [...prev.searchGoals, goal]
    }));
  };

  const goals = [
    { value: 'dating', label: 'Свидание' },
    { value: 'relationship', label: 'Отношения' },
    { value: 'friendship', label: 'Дружба' },
    { value: 'chat', label: 'Пообщаться' }
  ];

  if (!currentUser && !isEditing) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.title}>Добро пожаловать!</Text>
        <Text style={styles.subtitle}>Создайте свой профиль</Text>
        <TouchableOpacity style={styles.createButton} onPress={() => setIsEditing(true)}>
          <Text style={styles.createButtonText}>Создать профиль</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={40} color="#FF6B9D" />
        </View>
        {!isEditing && currentUser && (
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{currentUser.name}, {currentUser.age}</Text>
            <Text style={styles.userBio}>{currentUser.bio}</Text>
          </View>
        )}
      </View>

      {isEditing ? (
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Имя</Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(text) => setFormData(prev => ({ ...prev, name: text }))}
              placeholder="Ваше имя"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Возраст</Text>
            <TextInput
              style={styles.input}
              value={formData.age}
              onChangeText={(text) => setFormData(prev => ({ ...prev, age: text }))}
              placeholder="Ваш возраст"
              keyboardType="numeric"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>О себе</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={formData.bio}
              onChangeText={(text) => setFormData(prev => ({ ...prev, bio: text }))}
              placeholder="Расскажите о себе..."
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Пол</Text>
            <View style={styles.radioGroup}>
              {[
                { value: 'male', label: 'Мужской' },
                { value: 'female', label: 'Женский' },
                { value: 'other', label: 'Другой' }
              ].map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.radioOption,
                    formData.gender === option.value && styles.radioOptionSelected
                  ]}
                  onPress={() => setFormData(prev => ({ ...prev, gender: option.value }))}
                >
                  <Text style={[
                    styles.radioText,
                    formData.gender === option.value && styles.radioTextSelected
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Цели поиска</Text>
            <View style={styles.checkboxGroup}>
              {goals.map((goal) => (
                <TouchableOpacity
                  key={goal.value}
                  style={[
                    styles.checkboxOption,
                    formData.searchGoals.includes(goal.value) && styles.checkboxOptionSelected
                  ]}
                  onPress={() => toggleSearchGoal(goal.value)}
                >
                  <Text style={[
                    styles.checkboxText,
                    formData.searchGoals.includes(goal.value) && styles.checkboxTextSelected
                  ]}>
                    {goal.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Ищу</Text>
            <View style={styles.radioGroup}>
              {[
                { value: 'any', label: 'Любой пол' },
                { value: 'male', label: 'Мужчин' },
                { value: 'female', label: 'Женщин' }
              ].map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.radioOption,
                    formData.searchGender === option.value && styles.radioOptionSelected
                  ]}
                  onPress={() => setFormData(prev => ({ ...prev, searchGender: option.value }))}
                >
                  <Text style={[
                    styles.radioText,
                    formData.searchGender === option.value && styles.radioTextSelected
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.rangeGroup}>
            <View style={styles.rangeInput}>
              <Text style={styles.label}>Возраст от</Text>
              <TextInput
                style={styles.input}
                value={formData.searchAgeMin}
                onChangeText={(text) => setFormData(prev => ({ ...prev, searchAgeMin: text }))}
                keyboardType="numeric"
              />
            </View>
            <View style={styles.rangeInput}>
              <Text style={styles.label}>до</Text>
              <TextInput
                style={styles.input}
                value={formData.searchAgeMax}
                onChangeText={(text) => setFormData(prev => ({ ...prev, searchAgeMax: text }))}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Расстояние (км)</Text>
            <TextInput
              style={styles.input}
              value={formData.searchDistanceKm}
              onChangeText={(text) => setFormData(prev => ({ ...prev, searchDistanceKm: text }))}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.buttonGroup}>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
              disabled={saveUserMutation.isPending}
            >
              {saveUserMutation.isPending ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.saveButtonText}>Сохранить</Text>
              )}
            </TouchableOpacity>
            
            {currentUser && (
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setIsEditing(false)}
              >
                <Text style={styles.cancelButtonText}>Отмена</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      ) : (
        <View style={styles.profileActions}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setIsEditing(true)}
          >
            <Ionicons name="create-outline" size={20} color="white" />
            <Text style={styles.editButtonText}>Редактировать</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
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
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  createButton: {
    backgroundColor: '#FF6B9D',
    borderRadius: 25,
    paddingHorizontal: 30,
    paddingVertical: 15,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  header: {
    backgroundColor: '#FF6B9D',
    padding: 20,
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  userInfo: {
    alignItems: 'center',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 5,
  },
  userBio: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  radioGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  radioOption: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: 'white',
  },
  radioOptionSelected: {
    backgroundColor: '#FF6B9D',
    borderColor: '#FF6B9D',
  },
  radioText: {
    fontSize: 14,
    color: '#666',
  },
  radioTextSelected: {
    color: 'white',
  },
  checkboxGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  checkboxOption: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: 'white',
  },
  checkboxOptionSelected: {
    backgroundColor: '#FF6B9D',
    borderColor: '#FF6B9D',
  },
  checkboxText: {
    fontSize: 14,
    color: '#666',
  },
  checkboxTextSelected: {
    color: 'white',
  },
  rangeGroup: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 20,
  },
  rangeInput: {
    flex: 1,
  },
  buttonGroup: {
    gap: 10,
    marginTop: 20,
  },
  saveButton: {
    backgroundColor: '#FF6B9D',
    borderRadius: 25,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#ccc',
    borderRadius: 25,
    paddingVertical: 15,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: 'bold',
  },
  profileActions: {
    padding: 20,
  },
  editButton: {
    backgroundColor: '#FF6B9D',
    borderRadius: 25,
    paddingVertical: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  editButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
