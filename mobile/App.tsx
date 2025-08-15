
import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import HomeScreen from './src/screens/HomeScreen';
import MatchesScreen from './src/screens/MatchesScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ChatScreen from './src/screens/ChatScreen';
import { User } from './src/types';

const Tab = createBottomTabNavigator();
const queryClient = new QueryClient();

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    // Request location permissions
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Permission to access location was denied');
        return;
      }

      // Update location periodically
      const updateLocation = async () => {
        if (currentUser) {
          let location = await Location.getCurrentPositionAsync({});
          // Send location to backend
          try {
            await fetch(`https://your-replit-url.repl.co/api/users/${currentUser.id}/location`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                latitude: location.coords.latitude.toString(),
                longitude: location.coords.longitude.toString(),
              }),
            });
          } catch (error) {
            console.error('Location update error:', error);
          }
        }
      };

      updateLocation();
      const interval = setInterval(updateLocation, 60000);
      return () => clearInterval(interval);
    })();
  }, [currentUser]);

  return (
    <QueryClientProvider client={queryClient}>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused, color, size }) => {
              let iconName: keyof typeof Ionicons.glyphMap;

              if (route.name === 'Home') {
                iconName = focused ? 'heart' : 'heart-outline';
              } else if (route.name === 'Matches') {
                iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
              } else if (route.name === 'Profile') {
                iconName = focused ? 'person' : 'person-outline';
              } else {
                iconName = 'ellipse-outline';
              }

              return <Ionicons name={iconName} size={size} color={color} />;
            },
            tabBarActiveTintColor: '#FF6B9D',
            tabBarInactiveTintColor: 'gray',
            headerStyle: {
              backgroundColor: '#FF6B9D',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          })}
        >
          <Tab.Screen 
            name="Home" 
            options={{ title: 'Мемы' }}
          >
            {(props) => <HomeScreen {...props} currentUser={currentUser} setCurrentUser={setCurrentUser} />}
          </Tab.Screen>
          <Tab.Screen 
            name="Matches" 
            options={{ title: 'Метчи' }}
          >
            {(props) => <MatchesScreen {...props} currentUser={currentUser} />}
          </Tab.Screen>
          <Tab.Screen 
            name="Profile" 
            options={{ title: 'Профиль' }}
          >
            {(props) => <ProfileScreen {...props} currentUser={currentUser} setCurrentUser={setCurrentUser} />}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>
    </QueryClientProvider>
  );
}
