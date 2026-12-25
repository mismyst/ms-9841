import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

interface Step2Props {
  onNext: (college: string, email: string, phone: string) => Promise<void> | void;
  onBack: () => void;
  initialCollege?: string;
  initialEmail?: string;
  initialPhone?: string;
}

const COLLEGES = [
  { name: 'University of Hyderabad', location: 'Telangana' },
  { name: 'Anna University', location: 'Tamil Nadu' },
  { name: 'Savitribai Phule University', location: 'Maharashtra' },
  { name: 'University of Delhi', location: 'Delhi' },
  { name: 'University of Mumbai', location: 'Maharashtra' },
  { name: 'Bangalore University', location: 'Karnataka' },
];

export default function Step2({ onNext, onBack, initialCollege = '', initialEmail = '', initialPhone = '' }: Step2Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCollege, setSelectedCollege] = useState(initialCollege);
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!isValid || isLoading) return;
    setIsLoading(true);
    try {
      await onNext(selectedCollege, email, phone);
    } finally {
      setIsLoading(false);
    }
  };

  const scrollRef = useRef<ScrollView>(null);
  const phoneRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const phoneY = useRef(0);
  const emailY = useRef(0);

  const scrollToY = (y: number) => {
    scrollRef.current?.scrollTo({ y: Math.max(0, y - 24), animated: true });
  };

  const filteredColleges = COLLEGES.filter((college) =>
    college.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatPhoneNumber = (value: string) => {
    const digits = value.replace(/\D/g, '');
    return digits.slice(0, 10);
  };

  const isValid = selectedCollege.length > 0 && email.includes('@') && email.includes('.') && phone.length === 10;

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

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView ref={scrollRef} style={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.stepIndicator}>
          <View style={styles.stepLine} />
        </View>

        <Text style={styles.stepLabel}>Step 2/3</Text>
        <Text style={styles.title}>Which college are you in?</Text>
        <Text style={styles.subtitle}>This helps us show nearby tasks.</Text>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search your college/university"
            placeholderTextColor="#666"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="words"
            autoCorrect={false}
          />
        </View>

        <View style={styles.collegeList}>
          {filteredColleges.map((college, index) => (
            <Pressable
              key={index}
              style={[
                styles.collegeItem,
                selectedCollege === college.name && styles.collegeItemSelected,
              ]}
              onPress={() => setSelectedCollege(college.name)}
            >
              <Text style={[
                styles.collegeName,
                selectedCollege === college.name && { color: '#CFF56A' }
              ]}>
                {college.name}
              </Text>
              <Text style={[
                styles.collegeLocation,
                selectedCollege === college.name && { color: '#CFF56A' }
              ]}>
                / {college.location}.
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.emailTitle}>What's your mobile number.</Text>
        <Text style={styles.emailSubtitle}>We'll use this to contact you.</Text>

        <View onLayout={(e) => { phoneY.current = e.nativeEvent.layout.y; }}>
          <TextInput
            ref={phoneRef}
            style={styles.input}
            placeholder="Enter your mobile number"
            placeholderTextColor="#666"
            value={phone}
            onChangeText={(value) => setPhone(formatPhoneNumber(value))}
            keyboardType="phone-pad"
            maxLength={10}
            returnKeyType="next"
            onFocus={() => scrollToY(phoneY.current)}
            onSubmitEditing={() => emailRef.current?.focus()}
          />
        </View>

        <Text style={styles.emailTitle}>What's your college email.</Text>
        <Text style={styles.emailSubtitle}>We'll send a verification code.</Text>

        <View onLayout={(e) => { emailY.current = e.nativeEvent.layout.y; }}>
          <TextInput
            ref={emailRef}
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor="#666"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onFocus={() => scrollToY(emailY.current)}
            onSubmitEditing={handleSend}
          />
        </View>

        <TouchableOpacity
          style={[styles.button, (!isValid || isLoading) && styles.buttonDisabled]}
          onPress={handleSend}
          disabled={!isValid || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#000" size="small" />
          ) : (
            <Text style={styles.buttonText}>Send code</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
      </KeyboardAvoidingView>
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
    width: '66%',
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: '#000',
  },
  collegeList: {
    gap: 12,
    marginBottom: 32,
  },
  collegeItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  collegeItemSelected: {
    backgroundColor: '#000',
  },
  collegeName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
  },
  collegeLocation: {
    fontSize: 14,
    marginLeft: 4,
    color: '#666',
  },
  emailTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#000',
    marginBottom: 8,
  },
  emailSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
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
