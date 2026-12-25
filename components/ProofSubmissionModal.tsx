import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import {
  submitTaskProof,
  takePhoto,
  uploadProofImage,
} from '../lib/storage';

interface Task {
  id: string;
  title: string;
  budget: number;
  applicant_id?: string | null;
  user_id: string;
}

interface ProofSubmissionModalProps {
  visible: boolean;
  task: Task | null;
  currentUserId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ProofSubmissionModal({
  visible,
  task,
  currentUserId,
  onClose,
  onSuccess,
}: ProofSubmissionModalProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  // step: 'capture' | 'preview' | 'form'
  const { darkMode } = useTheme();
  const [step, setStep] = useState<'capture' | 'preview' | 'form'>('capture');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleTakePhoto = async () => {
    try {
      const photo = await takePhoto();
      if (photo) {
        setCapturedUri(photo.uri);
        setStep('preview');
      }
    } catch (error: any) {
      Alert.alert(
        'Permission Required',
        error.message === 'Camera permission denied'
          ? 'Please enable camera access in your device settings to take photos.'
          : 'Failed to take photo. Please try again.'
      );
    }
  };

  const handleConfirmPhoto = () => {
    setStep('form');
  };

  const handleRetakePhoto = async () => {
    setCapturedUri(null);
    setStep('capture');
    // immediately re-open camera
    try {
      const photo = await takePhoto();
      if (photo) {
        setCapturedUri(photo.uri);
        setStep('preview');
      }
    } catch (error: any) {
      Alert.alert(
        'Permission Required',
        error.message === 'Camera permission denied'
          ? 'Please enable camera access in your device settings to take photos.'
          : 'Failed to take photo. Please try again.'
      );
    }
  };

  const handleSubmit = async () => {
    if (!capturedUri || !task) {
      Alert.alert('Missing Information', 'Please take a photo first.');
      return;
    }

    setIsUploading(true);
    try {
      const proofUrl = await uploadProofImage(currentUserId, task.id, capturedUri);
      await submitTaskProof(task.id, proofUrl, description.trim() || undefined);
      setCapturedUri(null);
      setDescription('');
      setStep('capture');
      setShowSuccess(true);
    } catch (error) {
      console.error('❌ Error submitting proof:', error);
      Alert.alert('Error', 'Failed to submit proof. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleClose = () => {
    if (isUploading) return;
    if (capturedUri || description) {
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to close?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              setCapturedUri(null);
              setDescription('');
              setStep('capture');
              onClose();
            },
          },
        ]
      );
    } else {
      onClose();
    }
  };

  if (!task) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={darkMode ? '#000' : '#ffffff'} translucent={false} />
          <View style={styles.container}>

            {/* Upload overlay */}
            {isUploading && (
              <View style={styles.uploadOverlay}>
                <View style={styles.uploadCard}>
                  <ActivityIndicator size="large" color="#000" />
                  <Text style={styles.uploadingTitle}>Submitting Proof</Text>
                  <Text style={styles.uploadingSubtext}>Please wait while we upload your image...</Text>
                </View>
              </View>
            )}

            {/* Success popup */}
            {showSuccess && (
              <View style={styles.uploadOverlay}>
                <View style={styles.uploadCard}>
                  <View style={styles.successIconCircle}>
                    <Ionicons name="checkmark" size={36} color="#fff" />
                  </View>
                  <Text style={styles.uploadingTitle}>Proof Submitted!</Text>
                  <Text style={styles.uploadingSubtext}>The task creator will review your proof shortly.</Text>
                  <Pressable
                    style={styles.successButton}
                    onPress={() => { setShowSuccess(false); onSuccess(); onClose(); }}
                  >
                    <Text style={styles.successButtonText}>Done</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* ── STEP: CAPTURE ── */}
            {step === 'capture' && (
              <>
                <View style={styles.header}>
                  <Pressable onPress={handleClose} style={styles.closeButton}>
                    <Ionicons name="close" size={24} color="#000" />
                  </Pressable>
                  <Text style={styles.headerTitle}>Submit Proof</Text>
                  <View style={{ width: 24 }} />
                </View>

                <View style={styles.captureBody}>
                  <View style={styles.taskInfo}>
                    <Text style={styles.taskTitle}>{task.title}</Text>
                    <View style={styles.earningRow}>
                      <View style={styles.subsIcon}><Text style={styles.subsText}>S</Text></View>
                      <Text style={styles.earningAmount}>{task.budget} subs</Text>
                    </View>
                  </View>

                  <View style={styles.instructionBox}>
                    <Ionicons name="information-circle" size={20} color="#666" />
                    <Text style={styles.instructionText}>
                      Take a photo showing the completed task. You'll be able to preview and confirm before submitting.
                    </Text>
                  </View>

                  <View style={styles.capturePlaceholder}>
                    <Ionicons name="camera-outline" size={64} color="#ccc" />
                    <Text style={styles.capturePlaceholderText}>No photo taken yet</Text>
                  </View>
                </View>

                <View style={styles.bottomAction}>
                  <Pressable style={styles.cameraButton} onPress={handleTakePhoto}>
                    <Ionicons name="camera" size={22} color="#fff" />
                    <Text style={styles.cameraButtonText}>Take Photo</Text>
                  </Pressable>
                </View>
              </>
            )}

            {/* ── STEP: PREVIEW / CONFIRM ── */}
            {step === 'preview' && capturedUri && (
              <>
                <View style={styles.header}>
                  <Pressable onPress={() => { setCapturedUri(null); setStep('capture'); }} style={styles.closeButton}>
                    <Ionicons name="arrow-back" size={24} color="#000" />
                  </Pressable>
                  <Text style={styles.headerTitle}>Preview Photo</Text>
                  <View style={{ width: 24 }} />
                </View>

                <View style={styles.previewBody}>
                  <View style={styles.previewImageWrapper}>
                    <ExpoImage
                      source={{ uri: capturedUri }}
                      style={{ width: screenWidth - 32, height: (screenWidth - 32) * 0.75 }}
                      contentFit="contain"
                    />
                  </View>
                  <Text style={styles.previewHint}>Does this photo clearly show the completed task?</Text>
                </View>

                <View style={styles.bottomAction}>
                  <View style={styles.previewButtonRow}>
                    <Pressable style={styles.retakeButton} onPress={handleRetakePhoto}>
                      <Ionicons name="camera" size={18} color="#000" />
                      <Text style={styles.retakeButtonText}>Retake</Text>
                    </Pressable>
                    <Pressable style={styles.confirmButton} onPress={handleConfirmPhoto}>
                      <Ionicons name="checkmark" size={18} color="#fff" />
                      <Text style={styles.confirmButtonText}>Use This Photo</Text>
                    </Pressable>
                  </View>
                </View>
              </>
            )}

            {/* ── STEP: FORM + SUBMIT ── */}
            {step === 'form' && capturedUri && (
              <>
                <View style={styles.header}>
                  <Pressable onPress={() => setStep('preview')} style={styles.closeButton} disabled={isUploading}>
                    <Ionicons name="arrow-back" size={24} color="#000" />
                  </Pressable>
                  <Text style={styles.headerTitle}>Submit Proof</Text>
                  <View style={{ width: 24 }} />
                </View>

                <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
                  {/* Confirmed image thumbnail */}
                  <View style={styles.confirmedImageWrapper}>
                    <ExpoImage
                      source={{ uri: capturedUri }}
                      style={{ width: screenWidth - 32, height: 160, borderRadius: 12 }}
                      contentFit="cover"
                    />
                    <Pressable
                      style={styles.changePhotoButton}
                      onPress={() => setStep('preview')}
                      disabled={isUploading}
                    >
                      <Ionicons name="camera" size={14} color="#fff" />
                      <Text style={styles.changePhotoText}>Change</Text>
                    </Pressable>
                  </View>

                  <View style={styles.descriptionSection}>
                    <Text style={styles.label}>DESCRIPTION (OPTIONAL)</Text>
                    <TextInput
                      style={styles.textInput}
                      placeholder="Add notes about the completed task..."
                      placeholderTextColor="#999"
                      multiline
                      numberOfLines={4}
                      value={description}
                      onChangeText={setDescription}
                      editable={!isUploading}
                      maxLength={500}
                    />
                    <Text style={styles.characterCount}>{description.length}/500</Text>
                  </View>
                </ScrollView>

                <View style={styles.bottomAction}>
                  <Pressable
                    style={[styles.submitButton, isUploading && styles.submitButtonDisabled]}
                    onPress={handleSubmit}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <>
                        <ActivityIndicator color="#fff" />
                        <Text style={styles.submitButtonText}>Uploading...</Text>
                      </>
                    ) : (
                      <Text style={styles.submitButtonText}>Submit Proof</Text>
                    )}
                  </Pressable>
                </View>
              </>
            )}

          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },

  // ── Shared header ──
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#000',
  },

  // ── Step: Capture ──
  captureBody: {
    flex: 1,
    padding: 16,
    gap: 16,
  },
  taskInfo: {
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
  },
  taskTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 12,
  },
  earningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subsIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#CFF56A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subsText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  earningAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  instructionBox: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: '#F0F0F0',
    borderRadius: 12,
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: '#666',
  },
  capturePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
    gap: 12,
  },
  capturePlaceholderText: {
    fontSize: 14,
    color: '#bbb',
    fontWeight: '500',
  },

  // ── Step: Preview ──
  previewBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  previewImageWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  previewHint: {
    fontSize: 14,
    color: '#555',
    textAlign: 'center',
    paddingHorizontal: 24,
    lineHeight: 20,
  },
  previewButtonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  retakeButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#000',
    backgroundColor: '#fff',
  },
  retakeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
  },
  confirmButton: {
    flex: 2,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#000',
  },
  confirmButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },

  // ── Step: Form ──
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  confirmedImageWrapper: {
    position: 'relative',
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  changePhotoButton: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  changePhotoText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  descriptionSection: {
    marginBottom: 24,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#000',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  characterCount: {
    marginTop: 8,
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
  },

  // ── Shared bottom action ──
  bottomAction: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  cameraButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#000',
  },
  cameraButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  submitButton: {
    backgroundColor: '#000',
    paddingVertical: 16,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#999',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },

  // ── Upload / success overlay ──
  uploadOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  uploadCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingVertical: 36,
    paddingHorizontal: 28,
    alignItems: 'center',
    width: '80%',
    gap: 12,
  },
  uploadingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    marginTop: 4,
  },
  uploadingSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  successIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  successButton: {
    marginTop: 8,
    backgroundColor: '#000',
    paddingVertical: 14,
    paddingHorizontal: 48,
    borderRadius: 14,
  },
  successButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
