import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import OTPInput from '../OTPInput';

interface Step3Props {
  onNext: (otp: string) => void;
  onBack: () => void;
  email: string;
  onResendCode: () => void;
}

export default function Step3({ onNext, onBack, email, onResendCode }: Step3Props) {
  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(238); // 4:38 in seconds
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleComplete = async (code: string) => {
    // Auto-proceed when 8 digits are entered
    if (code.length === 8) {
      onNext(code);
    }
  };

  const handleVerify = () => {
    if (otp.length === 8) {
      onNext(otp);
    }
  };

  const handleResend = () => {
    setOtp('');
    setTimer(238);
    onResendCode();
  };

  return (
    <SafeAreaProvider style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#CFF56A" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.logo}>suburn</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.stepIndicator}>
          <View style={styles.stepLine} />
        </View>

        <Text style={styles.stepLabel}>Step 3/3</Text>
        <Text style={styles.title}>Verify your email address.</Text>
        <Text style={styles.subtitle}>
          Enter the 8-digit code from the mail we sent to{'\n'}
          <Text style={styles.email}>{email}</Text>
        </Text>

        <Text style={styles.timerText}>Code valid for {formatTime(timer)}</Text>

        <OTPInput
          length={8}
          value={otp}
          onChange={setOtp}
          onComplete={handleComplete}
        />

        <TouchableOpacity onPress={handleResend}>
          <Text style={styles.resendText}>
            Didn't recieve a code? <Text style={styles.resendLink}>Resend</Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, otp.length !== 8 && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={otp.length !== 8 || isVerifying}
        >
          <Text style={styles.buttonText}>
            {isVerifying ? 'Verifying...' : 'Verify Code'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#D7F266',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  logo: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  stepIndicator: {
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 2,
    marginBottom: 12,
    overflow: 'hidden',
  },
  stepLine: {
    height: '100%',
    width: '100%',
    backgroundColor: '#000',
    borderRadius: 2,
  },
  stepLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#000',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  email: {
    color: '#000',
    fontWeight: '600',
  },
  timerText: {
    fontSize: 14,
    color: '#FF6B6B',
    marginBottom: 24,
  },
  resendText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  resendLink: {
    color: '#000',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  button: {
    backgroundColor: '#000',
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#999',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
