import { useNavigation } from '@react-navigation/native';
import { useLayoutEffect, useState } from 'react';
import { SafeAreaView } from 'react-native';
import AuthSelection from '../../components/AuthSelection';
import LoginScreen from '../../components/LoginScreen';
import SignupFlow from '../../components/SignupFlow';

type AuthScreen = 'selection' | 'login' | 'signup';

export default function HomeScreen() {
  const [currentScreen, setCurrentScreen] = useState<AuthScreen>('selection');
  const navigation = useNavigation();

  useLayoutEffect(() => {
    navigation.getParent()?.setOptions({
      tabBarStyle: {
        display: 'none'
      }
    });
    return () => navigation.getParent()?.setOptions({
      tabBarStyle: undefined
    });
  }, [navigation]);

  const handleAuthSuccess = () => {
    // Navigate to main app or handle successful auth
    console.log('Auth successful!');
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'selection':
        return (
          <AuthSelection
            onSelectLogin={() => setCurrentScreen('login')}
            onSelectSignup={() => setCurrentScreen('signup')}
          />
        );
      case 'login':
        return (
          <LoginScreen
            onLoginSuccess={handleAuthSuccess}
            onBack={() => setCurrentScreen('selection')}
          />
        );
      case 'signup':
        return (
          <SignupFlow
            onSignupSuccess={handleAuthSuccess}
            onBack={() => setCurrentScreen('selection')}
          />
        );
    }
  };

  return <SafeAreaView style={{ flex: 1 }}>{renderScreen()}</SafeAreaView>;
}