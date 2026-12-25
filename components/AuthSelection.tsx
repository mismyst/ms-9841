import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

interface AuthSelectionProps {
  onSelectLogin: () => void;
  onSelectSignup: () => void;
}

export default function AuthSelection({ onSelectLogin, onSelectSignup }: AuthSelectionProps) {
  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* TOP CARD GROUP */}
        <View style={styles.topCards}>
          <Image
            source={require('../assets/images/card1.png')}
            style={[styles.card, styles.topLeft]}
          />
          <Image
            source={require('../assets/images/card2.png')}
            style={[styles.card, styles.topRight]}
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
        <View style={styles.bottomCards}>
          <Image
            source={require('../assets/images/card3.png')}
            style={[styles.card, styles.bottomLeft]}
          />
          <Image
            source={require('../assets/images/card4.png')}
            style={[styles.card, styles.bottomRight]}
          />
        </View>

        {/* BUTTONS */}
        <View style={styles.buttonsContainer}>
          <Pressable style={styles.signupButton} onPress={onSelectSignup}>
            <Text style={styles.signupButtonText}>Get Started</Text>
          </Pressable>
          
          <Pressable style={styles.loginButton} onPress={onSelectLogin}>
            <Text style={styles.loginButtonText}>Log In</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#CFF56A',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 30,
  },
  
  /* ===== COMMON CARD ===== */
  card: {
    width: 180,
    height: 260,
    borderRadius: 20,
  },

  /* ===== TOP CARDS ===== */
  topCards: {
    height: 300,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  topLeft: {
    position: 'absolute',
    left: 40,
    transform: [{ rotate: '-10deg' }],
  },

  topRight: {
    position: 'absolute',
    right: 40,
    transform: [{ rotate: '10deg' }],
  },

  /* ===== CENTER TEXT ===== */
  centerText: {
    marginTop: 10,
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  brand: {
    fontSize: 18,
    fontWeight: '600',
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
    marginTop: 30,
    height: 280,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  bottomLeft: {
    position: 'absolute',
    left: 40,
    transform: [{ rotate: '6deg' }],
  },

  bottomRight: {
    position: 'absolute',
    right: 40,
    transform: [{ rotate: '-6deg' }],
  },

  /* ===== BUTTONS ===== */
  buttonsContainer: {
    marginTop: 20,
    width: '100%',
    paddingHorizontal: 24,
    gap: 12,
  },

  signupButton: {
    backgroundColor: '#000',
    paddingHorizontal: 36,
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
  },

  signupButtonText: {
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
});
