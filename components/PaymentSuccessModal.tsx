import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Modal,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

interface PaymentSuccessModalProps {
  visible: boolean;
  amount: number;
  onRateHelper: () => void;
  onBackHome: () => void;
}

export default function PaymentSuccessModal({
  visible,
  amount,
  onRateHelper,
  onBackHome,
}: PaymentSuccessModalProps) {
  const { darkMode } = useTheme();
  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="pageSheet"
      onRequestClose={onBackHome}
    >
      <SafeAreaProvider>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={darkMode ? '#000' : '#ffffff'} translucent={false} />
        {/* Success Badge */}
        <View style={styles.successBadge}>
          <View style={styles.badgeInner}>
            <Ionicons name="checkmark" size={60} color="#000" />
          </View>
        </View>

        {/* Success Message */}
        <View style={styles.successIcon}>
          <Ionicons name="sparkles" size={24} color="#CFF56A" />
        </View>
        <Text style={styles.successAmount}>{amount} Sent!</Text>
        <Text style={styles.successMessage}>
          Make sure to rate the helper,{'\n'}this helps them help you better.
        </Text>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Pressable
            style={styles.rateButton}
            onPress={onRateHelper}
          >
            <Text style={styles.rateButtonText}>Rate Helper</Text>
            <Text style={styles.heartIcon}> ❤️</Text>
          </Pressable>

          <Pressable
            style={styles.homeButton}
            onPress={onBackHome}
          >
            <Text style={styles.homeButtonText}>Back home</Text>
          </Pressable>
        </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  successBadge: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
    // Add scalloped edge effect
    borderWidth: 0,
  },
  badgeInner: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 90,
  },
  successIcon: {
    marginBottom: 8,
  },
  successAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
  },
  successMessage: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 48,
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  rateButton: {
    backgroundColor: '#fff',
    paddingVertical: 18,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rateButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000',
  },
  heartIcon: {
    fontSize: 20,
  },
  homeButton: {
    backgroundColor: 'transparent',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
  },
  homeButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
  },
});
