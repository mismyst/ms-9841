import { useState } from 'react';
import LoginScreen from '../components/LoginScreen';
import SignupFlow from '../components/SignupFlow';
import SplashScreen from '../components/SplashScreen';
import TaskListing from '../components/TaskListing';

type Stage = 'splash' | 'signup' | 'login' | 'app';

export default function Index() {
  const [stage, setStage] = useState<Stage>('splash');

  if (stage === 'splash') {
    return (
      <SplashScreen 
        onGetStarted={() => setStage('signup')} 
        onLogin={() => setStage('login')}
      />
    );
  }

  if (stage === 'signup') {
    return (
      <SignupFlow 
        onSignupSuccess={() => setStage('app')}
        onBack={() => setStage('splash')}
      />
    );
  }

  if (stage === 'login') {
    return (
      <LoginScreen 
        onLoginSuccess={() => setStage('app')}
        onBack={() => setStage('splash')}
      />
    );
  }

  return <TaskListing />;
}