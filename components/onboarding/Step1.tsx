import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

interface Step1Props {
  onNext: (firstName: string, lastName: string) => void;
  onBack?: () => void;
  initialFirstName?: string;
  initialLastName?: string;
}

const TERMS_SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    body: 'By accessing or using this application, you agree to be legally bound by these Terms and Conditions. If you do not agree, you must not use the platform.',
  },
  {
    title: '2. Eligibility',
    body: 'Users must be 18 years or older or the legal age of majority in their jurisdiction. Users must provide accurate registration details. The Company reserves the right to suspend or terminate accounts that provide false information.',
  },
  {
    title: '3. Nature of the Platform',
    body: 'The platform acts solely as a technology intermediary connecting students with earning opportunities. Users act independently and are not employees of the Company.',
  },
  {
    title: '4. User Responsibilities',
    body: 'Users agree to comply with all applicable laws and must not engage in illegal activities including but not limited to transporting illegal substances, weapons, explosives, stolen goods, counterfeit items, or any prohibited goods.',
  },
  {
    title: '5. Zero Tolerance for Illegal Activities',
    body: 'The platform strictly prohibits drug transportation, human trafficking, harassment, scams, sexual exploitation, or any criminal offense. Violations will result in termination and possible reporting to authorities. The Company shall not be held responsible for any criminal activity conducted by users.',
  },
  {
    title: '6. Women Safety Policy',
    body: 'Harassment, stalking, inappropriate behavior, or threats toward any user will result in immediate suspension. While the Company promotes safety, it cannot guarantee personal safety during offline interactions. Users engage at their own risk.',
  },
  {
    title: '7. Transportation & Delivery Disclaimer',
    body: 'Users are solely responsible for verifying the legality of items transported. The Company does not inspect or monitor physical goods and shall not be liable for any seizure, arrest, or legal consequences.',
  },
  {
    title: '8. Independent Contractor Status',
    body: 'Users are independent individuals and not employees, partners, or agents of the Company. Users are responsible for their own taxes and insurance.',
  },
  {
    title: '9. Payment Terms',
    body: 'Payments are processed as per the app terms. Service fees may apply. The Company is not responsible for third-party payment delays.',
  },
  {
    title: '10. Limitation of Liability',
    body: 'To the fullest extent permitted by law, the Company and its owner shall not be liable for personal injury, loss, theft, fraud, harassment, government action, or damages arising from user misconduct. Use of the platform is at your own risk.',
  },
  {
    title: '11. Indemnification',
    body: 'Users agree to indemnify and hold harmless the Company and its owner from any claims, damages, liabilities, or legal fees arising from violations of these Terms or illegal activities.',
  },
  {
    title: '12. Account Termination',
    body: 'The Company may suspend or terminate accounts without notice for violations of law, fraud, or safety breaches.',
  },
  {
    title: '13. Cooperation with Authorities',
    body: 'The Company reserves the right to investigate suspicious activities and cooperate with law enforcement when legally required.',
  },
  {
    title: '14. No Guarantee of Earnings',
    body: 'The Company does not guarantee income or profits. Earnings depend on demand and user effort.',
  },
  {
    title: '15. Modification of Terms',
    body: 'The Company may update these Terms at any time. Continued use constitutes acceptance of revised terms.',
  },
  {
    title: '16. Governing Law',
    body: 'These Terms shall be governed by the applicable laws of the jurisdiction in which the Company operates.',
  },
];

export default function Step1({ onNext, onBack, initialFirstName = '', initialLastName = '' }: Step1Props) {
  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const isValid = firstName.trim().length > 0 && lastName.trim().length > 0 && termsAccepted;

  return (

      <SafeAreaProvider style={styles.container}>
             <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#CFF56A" />
      
      <View style={styles.header}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
        )}
        <Text style={styles.logo}>suburn</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.stepIndicator}>
          <View style={styles.stepLine} />
        </View>

        <Text style={styles.stepLabel}>Step 1/3</Text>
        <Text style={styles.title}>What should we call you?</Text>
        <Text style={styles.subtitle}>This will be visible to other students.</Text>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="First name"
            placeholderTextColor="#666"
            value={firstName}
            onChangeText={setFirstName}
            autoCapitalize="words"
            autoCorrect={false}
          />

          <TextInput
            style={styles.input}
            placeholder="Last name"
            placeholderTextColor="#666"
            value={lastName}
            onChangeText={setLastName}
            autoCapitalize="words"
            autoCorrect={false}
          />
        </View>

        {/* Terms & Conditions checkbox */}
        <TouchableOpacity
          style={styles.termsRow}
          onPress={() => setTermsAccepted(prev => !prev)}
          activeOpacity={0.7}
        >
          <View style={[styles.checkbox, termsAccepted && styles.checkboxChecked]}>
            {termsAccepted && <Ionicons name="checkmark" size={14} color="#D7F266" />}
          </View>
          <Text style={styles.termsText}>
            I agree to the{' '}
            <Text
              style={styles.termsLink}
              onPress={e => { e.stopPropagation(); setShowTerms(true); }}
            >
              Terms &amp; Conditions
            </Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, !isValid && styles.buttonDisabled]}
          onPress={() => isValid && onNext(firstName, lastName)}
          disabled={!isValid}
        >
          <Text style={styles.buttonText}>Continue</Text>
        </TouchableOpacity>
      </View>

      {/* Terms & Conditions Modal */}
      <Modal
        visible={showTerms}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowTerms(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Terms &amp; Conditions</Text>
            <TouchableOpacity onPress={() => setShowTerms(false)} style={styles.modalClose}>
              <Ionicons name="close" size={22} color="#000" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalContent}
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.modalLastUpdated}>Last updated: February 2026</Text>

            {TERMS_SECTIONS.map((section, index) => (
              <View key={index} style={styles.termsSectionBlock}>
                <Text style={styles.termsSectionTitle}>{section.title}</Text>
                <Text style={styles.termsSectionBody}>{section.body}</Text>
              </View>
            ))}

            <View style={styles.modalFooterGap} />
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={styles.acceptButton}
              onPress={() => { setTermsAccepted(true); setShowTerms(false); }}
            >
              <Text style={styles.acceptButtonText}>Accept &amp; Close</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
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
    width: '33%',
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
    marginBottom: 32,
  },
  inputContainer: {
    gap: 16,
    marginBottom: 32,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 16,
    color: '#000',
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

  // ── Terms checkbox ──────────────────────────────────────────
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#000',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: '#000',
    borderColor: '#000',
  },
  termsText: {
    fontSize: 13,
    color: '#333',
    flex: 1,
    lineHeight: 20,
  },
  termsLink: {
    color: '#000',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },

  // ── Terms & Conditions Modal ─────────────────────────────────
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E8E8E8',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#000',
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F2F2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    flex: 1,
  },
  modalContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  modalLastUpdated: {
    fontSize: 12,
    color: '#999',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  termsSectionBlock: {
    marginBottom: 20,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#D7F266',
  },
  termsSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    marginBottom: 6,
  },
  termsSectionBody: {
    fontSize: 13,
    color: '#444',
    lineHeight: 20,
  },
  modalFooterGap: {
    height: 16,
  },
  modalFooter: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
  },
  acceptButton: {
    backgroundColor: '#000',
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
  },
  acceptButtonText: {
    color: '#D7F266',
    fontSize: 16,
    fontWeight: '700',
  },
});
