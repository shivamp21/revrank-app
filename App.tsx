import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { User } from './types';
import { getCurrentUser, onAuthStateChange } from './services/authService';
import LoginView from './views/LoginView';
import FeedView from './views/FeedView';
import CameraView from './views/CameraView';
import GarageView from './views/GarageView';
import LeaderboardView from './views/LeaderboardView';
import FriendsView from './views/FriendsView';
import SettingsView from './views/SettingsView';
import SpotDetailModal from './components/SpotDetailModal';
import LoadingSpinner from './components/LoadingSpinner';
import Toast from 'react-native-toast-message';
import { getPendingRequestsCount } from './services/friendsService';
import { Ionicons } from '@expo/vector-icons';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | null = null;

    // Shorter timeout for faster initial render
    const timeoutId = setTimeout(() => {
      if (mounted) {
        console.warn('App loading timeout - proceeding without auth check');
        setLoading(false);
      }
    }, 3000); // Reduced from 10s to 3s

    const checkAuth = async () => {
      try {
        // Add timeout to getCurrentUser to prevent hanging
        const authPromise = getCurrentUser();
        const timeoutPromise = new Promise<null>((resolve) => {
          setTimeout(() => resolve(null), 2000);
        });

        const currentUser = await Promise.race([authPromise, timeoutPromise]) as User | null;
        
        if (mounted) {
          clearTimeout(timeoutId);
          if (currentUser) {
            setUser(currentUser);
          }
          setLoading(false);
        }
      } catch (error: any) {
        console.error('Auth check error:', error);
        if (mounted) {
          clearTimeout(timeoutId);
          setLoading(false);
        }
      }
    };

    // Delay auth check slightly to let app render first
    setTimeout(() => {
      checkAuth();
    }, 100);

    try {
      unsubscribe = onAuthStateChange((user) => {
        if (mounted) {
          setUser(user);
        }
      });
    } catch (error: any) {
      console.error('Failed to set up auth listener:', error);
      if (mounted) {
        clearTimeout(timeoutId);
        setLoading(false);
      }
    }

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  const loadPendingCount = async () => {
    if (!user) {
      setPendingRequestsCount(0);
      return;
    }
    try {
      const count = await getPendingRequestsCount(user.id);
      setPendingRequestsCount(count);
    } catch (error) {
      console.error('Failed to load pending requests count:', error);
    }
  };

  useEffect(() => {
    if (!user) {
      setPendingRequestsCount(0);
      return;
    }

    loadPendingCount();
    const interval = setInterval(loadPendingCount, 10000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    setLoading(false);
  };

  const handleLogout = () => {
    setUser(null);
  };

  const handleSpotAdded = (newSpot: CarSpot) => {
    if (user) {
      const updatedUser = {
        ...user,
        totalScore: user.totalScore + newSpot.score,
        spotsCount: user.spotsCount + 1,
      };
      setUser(updatedUser);
    }
  };

  const handleUserUpdated = (updatedUser: User) => {
    setUser(updatedUser);
  };

  const MainTabs = () => {
    const insets = useSafeAreaInsets();

    return (
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap;

            if (route.name === 'Feed') {
              iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Scan') {
            iconName = 'qr-code-outline';
            } else if (route.name === 'Friends') {
              iconName = focused ? 'people' : 'people-outline';
            } else if (route.name === 'Garage') {
              iconName = focused ? 'car-sport' : 'car-sport-outline';
            } else if (route.name === 'Leaderboard') {
              iconName = focused ? 'trophy' : 'trophy-outline';
            } else {
              iconName = 'ellipse-outline';
            }

            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#EF4444',
          tabBarInactiveTintColor: '#6B7280',
          tabBarStyle: [
            styles.tabBar,
            {
              height: 60 + insets.bottom,
              paddingBottom: Math.max(insets.bottom, 10),
              paddingTop: 8,
            },
          ],
          tabBarLabelStyle: {
            marginBottom: 4,
            fontSize: 12,
          },
          tabBarItemStyle: {
            paddingVertical: 4,
          },
          tabBarSafeAreaInset: { bottom: 0, top: 0 },
          headerShown: false,
        })}
      >
        <Tab.Screen 
          name="Feed" 
          component={FeedView} 
          initialParams={{ currentUser: user }}
          listeners={{
            focus: () => {
              // Refresh feed when tab is focused
            },
          }}
        />
        <Tab.Screen 
          name="Scan" 
          component={CameraView}
          initialParams={{ currentUser: user }}
          listeners={{
            focus: () => {
              // Refresh when tab is focused
            },
          }}
          options={{
            tabBarLabel: 'Scan',
            tabBarIcon: ({ color, size }) => (
              <View style={styles.scanButtonContainer}>
                <View style={styles.scanButton}>
                  <Ionicons name="qr-code-outline" size={size + 4} color="#FFFFFF" />
                </View>
              </View>
            ),
            tabBarButton: (props) => (
              <TouchableOpacity
                {...props}
                style={styles.scanTabButton}
                activeOpacity={0.7}
              />
            ),
          }}
        />
        <Tab.Screen 
          name="Friends" 
          component={FriendsView}
          initialParams={{ currentUser: user }}
          listeners={{
            focus: () => {
              // Refresh pending count when tab is focused
              loadPendingCount();
            },
          }}
          options={{
            tabBarBadge: pendingRequestsCount > 0 ? (pendingRequestsCount > 99 ? '99+' : pendingRequestsCount) : undefined,
          }}
        />
        <Tab.Screen 
          name="Garage" 
          component={GarageView}
          initialParams={{ user }}
        />
        <Tab.Screen 
          name="Leaderboard" 
          component={LeaderboardView}
          initialParams={{ currentUser: user }}
        />
      </Tab.Navigator>
    );
  };

  let content = null;

  if (loading) {
    content = (
      <View style={styles.loadingContainer}>
        <LoadingSpinner size="lg" />
      </View>
    );
  } else if (!user) {
    content = <LoginView onLogin={handleLogin} />;
  } else {
    content = (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen 
            name="Settings" 
            component={SettingsView}
            options={{ presentation: 'modal' }}
            initialParams={{ currentUser: user, onSignOut: handleLogout }}
          />
          <Stack.Screen 
            name="SpotDetail" 
            component={SpotDetailModal}
            options={{ presentation: 'modal' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {content}
        <StatusBar style="light" />
        <Toast />
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBar: {
    backgroundColor: '#111827',
    borderTopColor: '#1F2937',
    borderTopWidth: 1,
  },
  scanTabButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 8,
  },
  scanButtonContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -20,
  },
  scanButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#111827',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default App;
