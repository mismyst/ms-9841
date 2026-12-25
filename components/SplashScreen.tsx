import { useNavigation } from '@react-navigation/native';
import { useLayoutEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

type SplashScreenProps = {
  onGetStarted: () => void;
  onLogin: () => void;
};

export default function HomeScreen({ onGetStarted, onLogin }: SplashScreenProps) {

  const navigation = useNavigation();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  // Fixed vertical costs: paddingTop + paddingBottom + 2 buttons + brand text + heading + margins
  const FIXED = 40 + 30 + 116 + 26 + 120 + 50;
  const cardSectionH = Math.max(100, Math.floor((screenHeight - FIXED) / 2));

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


  return (
    
    <View style={styles.container}>
      {/* TOP CARD GROUP */}
      <View style={[styles.topCards, { height: cardSectionH, width: screenWidth }]}>
        <Image
          source={require('../assets/images/groupcards1.png')}
          style={{ width: screenWidth, height: cardSectionH }}
          resizeMode="contain"
        />
      </View>

      {/* CENTER TEXT */}
      <View style={styles.centerText}>
        <Text style={styles.brand}>suburn</Text>
        <Text style={styles.heading}>
          Request Tasks,{'\n'}
          Complete Them &{'\n'}
          Earn Money
        </Text>
      </View>

      {/* BOTTOM CARD GROUP */}
      <View style={[styles.bottomCards, { height: cardSectionH, width: screenWidth }]}>
        <Image
          source={require('../assets/images/groupcards2.png')}
          style={{ width: screenWidth, height: cardSectionH }}
          resizeMode="contain"
        />
      </View>

      {/* BUTTONS */}
      <View style={styles.buttonsContainer}>
        <Pressable style={styles.getStartedButton} onPress={onGetStarted}>
          <Text style={styles.getStartedButtonText}>Get Started</Text>
        </Pressable>
        
        <Pressable style={styles.loginButton} onPress={onLogin}>
          <Text style={styles.loginButtonText}>Log In</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#D7F266',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 50,
  },
    cardContainer: {
    position: 'absolute',
    width: 300,
    height: 260,
    overflow : 'visible',
  },
  
  /* ===== COMMON CARD ===== */
  card: {
    width: 180,
    height: 260,
    borderRadius: 20,
  },

  /* ===== TOP CARDS ===== */
  topCards: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  topLeft: {
    position: 'absolute',
    left: 20,
    top: 10,
  },

  topRight: {
    position: 'absolute',
    right: 60,
  },

  /* ===== CENTER TEXT ===== */
  centerText: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  brand: {
    fontSize: 48,
    fontWeight: '900',
    marginBottom: 8,
  },

  heading: {
    fontSize: 32,
    fontWeight: '900',
    lineHeight: 38,
    textAlign: 'center',
  },

  /* ===== BOTTOM CARDS ===== */
  bottomCards: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  bottomLeft: {
    position: 'absolute',
    left: 40,
    transform: [{ rotate: '6deg' }],
  },

  bottomRight: {
    position: 'absolute',
    right: 40,
  },

  /* ===== BUTTONS ===== */
  buttonsContainer: {
    width: '100%',
    paddingHorizontal: 24,
    gap: 12,
  },

  getStartedButton: {
    backgroundColor: '#000',
    paddingHorizontal: 36,
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },

  getStartedButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  loginButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 36,
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000',
  },

  loginButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },

  /* ===== OLD BUTTON (KEEP FOR NOW) ===== */
  button: {
    marginTop: 20,
    backgroundColor: '#000',
    paddingHorizontal: 36,
    paddingVertical: 14,
    borderRadius: 30,
    marginBottom: 20, // Added some bottom margin for better spacing
  },

  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});