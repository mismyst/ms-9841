import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import OTPInput from '../OTPInput';

interface Step4Props {
  onNext: (phone: string, otp: string) => void;
  onBack: () => void;
  initialPhone?: string;
  onSendPhoneOTP: (phone: string) => Promise<void>;
}

export default function Step4({ onNext, onBack, initialPhone = '', onSendPhoneOTP }: Step4Props) {
  const [phone, setPhone] = useState(initialPhone.replace('+91', ''));
  const [otp, setOtp] = useState('');
  const [showOTP, setShowOTP] = useState(false);
  const [timer, setTimer] = useState(238); // 4:38 in seconds
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (!showOTP) return;
    
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [showOTP]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatPhoneNumber = (value: string) => {
    // Remove all non-digits
    const digits = value.replace(/\D/g, '');
    return digits.slice(0, 10);
  };

  const handlePhoneChange = (value: string) => {
    setPhone(formatPhoneNumber(value));
  };

  const handleSendCode = async () => {
    if (phone.length === 10) {
      try {
        await onSendPhoneOTP(`+91${phone}`);
        setShowOTP(true);
      } catch (error) {
        // Error is handled in parent
      }
    }
  };

  const handleComplete = async (code: string) => {
    setIsVerifying(true);
    // The actual verification will happen in the parent component
    setIsVerifying(false);
  };

  const handleVerify = () => {
    if (otp.length === 6) {
      onNext(`+91${phone}`, otp);
    }
  };

  const handleResend = async () => {
    setOtp('');
    setTimer(238);
    try {
      await onSendPhoneOTP(`+91${phone}`);
    } catch (error) {
      // Error is handled in parent
    }
  };

  if (!showOTP) {
    return (
      <SafeAreaProvider style={styles.container}>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar barStyle="dark-content" backgroundColor="#CFF56A" />
        
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.logo}>couchpotato</Text>
        </View>

        <View style={styles.content}>
          <View style={styles.stepIndicator}>
            <View style={styles.stepLine} />
          </View>

          <Text style={styles.stepLabel}>Step 4/5</Text>
          <Text style={styles.title}>What's your mobile number.</Text>
          <Text style={styles.subtitle}>We'll send a verification code.</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter your mobile number"
            placeholderTextColor="#666"
            value={phone}
            onChangeText={handlePhoneChange}
            keyboardType="phone-pad"
            maxLength={10}
          />

          <TouchableOpacity
            style={[styles.button, phone.length !== 10 && styles.buttonDisabled]}
            onPress={handleSendCode}
            disabled={phone.length !== 10}
          >
            <Text style={styles.buttonText}>Send code</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider style={styles.container}>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#CFF56A" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setShowOTP(false)} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.logo}>couchpotato</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.stepIndicator}>
          <View style={styles.stepLine} />
        </View>

        <Text style={styles.stepLabel}>Step 4/5</Text>
        <Text style={styles.title}>Verify your mobile number.</Text>
        <Text style={styles.subtitle}>
          Enter the 6-digit code from the mail we sent to{'\n'}
          <Text style={styles.phone}>+91 {phone} XXXXX</Text>
        </Text>

        <Text style={styles.timerText}>Code valid for {formatTime(timer)}</Text>

        <OTPInput
          length={6}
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
          style={[styles.button, otp.length !== 6 && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={otp.length !== 6 || isVerifying}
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
    width: '80%',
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
    marginBottom: 24,
  },
  phone: {
    color: '#000',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 16,
    color: '#000',
    marginBottom: 24,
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
