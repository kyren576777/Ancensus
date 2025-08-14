/**
 * Ancensus Mobile App - React Native
 * Features: Cross-platform mobile genealogy app with AR/VR integration
 */

import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider as PaperProvider } from 'react-native-paper';
import { Provider as ReduxProvider } from 'react-redux';
import { StatusBar, Platform, Alert } from 'react-native';
import * as Location from 'expo-location';
import * as Camera from 'expo-camera';
import * as Sensors from 'expo-sensors';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Import screens
import HomeScreen from './src/screens/HomeScreen';
import FamilyTreeScreen from './src/screens/FamilyTreeScreen';
import ARCameraScreen from './src/screens/ARCameraScreen';
import DNAScreen from './src/screens/DNAScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import LoginScreen from './src/screens/LoginScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import SyncScreen from './src/screens/SyncScreen';

// Import context providers
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { OfflineProvider } from './src/context/OfflineContext';
import { LocationProvider } from './src/context/LocationContext';

// Import Redux store
import { store } from './src/store/store';

// Import theme
import { theme } from './src/theme/theme';

// Import services
import { initializeServices } from './src/services/initialization';
import { syncOfflineData } from './src/services/syncService';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Main Tab Navigator
const MainTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          switch (route.name) {
            case 'Home':
              iconName = 'home';
              break;
            case 'Family Tree':
              iconName = 'account-tree';
              break;
            case 'AR Camera':
              iconName = 'camera-alt';
              break;
            case 'DNA':
              iconName = 'biotech';
              break;
            case 'Profile':
              iconName = 'person';
              break;
            default:
              iconName = 'help';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          backgroundColor: 'white',
          borderTopWidth: 1,
          borderTopColor: '#e0e0e0',
          paddingBottom: Platform.OS === 'ios' ? 20 : 5,
          height: Platform.OS === 'ios' ? 85 : 60,
        },
        headerStyle: {
          backgroundColor: theme.colors.primary,
        },
        headerTintColor: 'white',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Family Tree" component={FamilyTreeScreen} />
      <Tab.Screen name="AR Camera" component={ARCameraScreen} />
      <Tab.Screen name="DNA" component={DNAScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

// Auth Stack Navigator
const AuthStackNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
    </Stack.Navigator>
  );
};

// App Navigator
const AppNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <SyncScreen />; // Show loading screen while checking auth
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Stack.Screen name="Main" component={MainTabNavigator} />
        ) : (
          <Stack.Screen name="Auth" component={AuthStackNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

// Main App Component
const App = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [permissions, setPermissions] = useState({
    camera: false,
    location: false,
    notifications: false,
  });

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize services
      await initializeServices();

      // Request permissions
      await requestPermissions();

      // Sync offline data if available
      await syncOfflineData();

      setIsInitialized(true);
    } catch (error) {
      console.error('App initialization error:', error);
      Alert.alert(
        'Initialization Error',
        'There was an error starting the app. Please try again.',
        [{ text: 'OK', onPress: () => setIsInitialized(true) }]
      );
    }
  };

  const requestPermissions = async () => {
    try {
      // Camera permission
      const { status: cameraStatus } = await Camera.requestCameraPermissionsAsync();
      
      // Location permission
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();

      // Notification permission (handled by expo-notifications if needed)
      
      setPermissions({
        camera: cameraStatus === 'granted',
        location: locationStatus === 'granted',
        notifications: true, // Default to true for now
      });

      // Alert user if critical permissions are denied
      if (cameraStatus !== 'granted') {
        Alert.alert(
          'Camera Permission Required',
          'Camera access is needed for AR features and document scanning.',
          [{ text: 'OK' }]
        );
      }

      if (locationStatus !== 'granted') {
        Alert.alert(
          'Location Permission Required',
          'Location access helps us provide location-based ancestry information.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Permission request error:', error);
    }
  };

  if (!isInitialized) {
    return <SyncScreen message="Initializing Ancensus..." />;
  }

  return (
    <ReduxProvider store={store}>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <OfflineProvider>
            <LocationProvider>
              <StatusBar
                barStyle={Platform.OS === 'ios' ? 'light-content' : 'light-content'}
                backgroundColor={theme.colors.primary}
              />
              <AppNavigator />
            </LocationProvider>
          </OfflineProvider>
        </AuthProvider>
      </PaperProvider>
    </ReduxProvider>
  );
};

export default App;
