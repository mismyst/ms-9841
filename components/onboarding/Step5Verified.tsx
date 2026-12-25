import React from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

const SubrnFrame = require('../../assets/images/Subrn App Design Frame 27.svg').default;

interface Step5VerifiedProps {
  onComplete: () => void;
}

export default function Step5Verified({ onComplete }: Step5VerifiedProps) {
  return (
    <SafeAreaProvider style={styles.container}>
            <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#CFF56A" />
      
      <View style={styles.header}>
        <Text style={styles.logo}>Suburn</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.stepIndicator}>
          <View style={styles.stepLineFull} />
        </View>

        <View style={styles.centerContent}>
          <View style={styles.checkmarkContainer}>
            <SubrnFrame width={160} height={160} />
          </View>

          <Text style={styles.title}>You're verified!</Text>
          <Text style={styles.subtitle}>
            You're all set to start requesting tasks{'\n'}and earning money.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={onComplete}
        >
          <Text style={styles.buttonText}>Let's Go!!</Text>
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
    paddingHorizontal: 24,
    paddingTop: 20,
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
    justifyContent: 'space-between',
  },
  stepIndicator: {
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 2,
    marginBottom: 12,
    overflow: 'hidden',
  },
  stepLineFull: {
    height: '100%',
    width: '100%',
    backgroundColor: '#000',
    borderRadius: 2,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -80,
  },
  checkmarkContainer: {
    marginBottom: 40,
  },
  
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#000',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#000',
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
