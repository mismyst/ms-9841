import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { verifyEmailOTP } from '../lib/auth';
import { supabase } from '../lib/supabase';
import Step3 from './onboarding/Step3';
import Step5Verified from './onboarding/Step5Verified';
import FlowAlert, { FlowAlertType } from './ui/FlowAlert';

type LoginStep = 'email' | 'otp' | 'verified';

interface LoginScreenProps {
  onLoginSuccess: () => void;
  onBack: () => void;
}

export default function LoginScreen({ onLoginSuccess, onBack }: LoginScreenProps) {
  const [currentStep, setCurrentStep] = useState<LoginStep>('email');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [flowAlert, setFlowAlert] = useState<{ type: FlowAlertType; title: string; message: string } | null>(null);
  const showAlert = (type: FlowAlertType, title: string, message?: string) =>
    setFlowAlert({ type, title, message: message ?? '' });

  const handleEmailSubmit = async () => {
    if (!email.includes('@') || !email.includes('.')) {
      showAlert('error', 'Invalid Email', 'Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    try {
      // Send OTP to email - Supabase will handle user existence check
      const { error } = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: false, // Don't create new user on login
          emailRedirectTo: undefined,
        },
      });

      if (error) {
        // Check if it's a "user not found" error
        if (error.message.includes('User not found') || error.status === 400) {
          showAlert('error', 'Account Not Found', 'No account found with this email. Please sign up first.');
        } else {
          showAlert('error', 'Error', error.message);
        }
        return;
      }

      showAlert('success', 'Code Sent', 'Verification code sent to your email!');
      setCurrentStep('otp');
    } catch (error) {
      showAlert('error', 'Error', 'Failed to send verification code');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOTPVerify = async (otp: string) => {
    try {
      const { data, error } = await verifyEmailOTP(email, otp);
      
      if (error) {
        showAlert('error', 'Invalid Code', error.message || 'Invalid verification code');
        return;
      }

      if (!data.session) {
        showAlert('error', 'Error', 'Verification failed. Please try again.');
        return;
      }

      setCurrentStep('verified');
    } catch (error) {
      showAlert('error', 'Error', 'Failed to verify code');
      console.error(error);
    }
  };

  const handleResendCode = async () => {
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email,
      });

      if (error) {
        showAlert('error', 'Error', error.message);
      } else {
        showAlert('success', 'Code Sent', 'Verification code sent!');
      }
    } catch (error) {
      showAlert('error', 'Error', 'Failed to resend code');
    }
  };

  // Single return wrapper so FlowAlert overlays all steps
  return (
    <View style={{ flex: 1 }}>
      {currentStep === 'otp' && (
        <Step3
          onNext={handleOTPVerify}
          onBack={() => setCurrentStep('email')}
          email={email}
          onResendCode={handleResendCode}
        />
      )}
      {currentStep === 'verified' && <Step5Verified onComplete={onLoginSuccess} />}
      {currentStep === 'email' && (
        <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#CFF56A" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.logo}>suburn</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Welcome back!</Text>
        <Text style={styles.subtitle}>Enter your email to log in</Text>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor="#666"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
          />
        </View>

        <TouchableOpacity
          style={[styles.button, (!email.includes('@') || isLoading) && styles.buttonDisabled]}
          onPress={handleEmailSubmit}
          disabled={!email.includes('@') || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#000" size="small" />
          ) : (
            <Text style={styles.buttonText}>Continue</Text>
          )}
        </TouchableOpacity>
      </View>
        </SafeAreaView>
      )}
      <FlowAlert
        visible={!!flowAlert}
        type={flowAlert?.type ?? 'success'}
        title={flowAlert?.title ?? ''}
        message={flowAlert?.message}
        onDismiss={() => setFlowAlert(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#CFF56A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 16,
  },
  backButton: {
    padding: 4,
  },
  logo: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    marginBottom: 12,
    color: '#000',
  },
  subtitle: {
    fontSize: 16,
    color: '#333',
    marginBottom: 32,
    lineHeight: 22,
  },
  inputContainer: {
    gap: 16,
    marginBottom: 32,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  button: {
    backgroundColor: '#000',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
