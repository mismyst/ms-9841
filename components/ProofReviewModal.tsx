import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { approveTaskProof, rejectTaskProof } from '../lib/storage';
import SuburnIcon from './SuburnIcon';

interface Task {
  id: string;
  title: string;
  description: string;
  budget: number;
  proof_url?: string;
  proof_description?: string;
  proof_submitted_at?: string;
  applicant_id?: string | null;
}

interface ProofReviewModalProps {
  visible: boolean;
  task: Task | null;
  helperName?: string;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
}

export default function ProofReviewModal({
  visible,
  task,
  helperName = 'Helper',
  onClose,
  onApprove,
  onReject,
}: ProofReviewModalProps) {
  const { darkMode } = useTheme();
  const [isProcessing, setIsProcessing] = useState(false);
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showApproveConfirm, setShowApproveConfirm] = useState(false);

  const handleApprove = () => {
    console.log('🔵 APPROVE BUTTON CLICKED!');
    console.log('Task data:', task);
    
    if (!task) {
      console.log('❌ No task data!');
      Alert.alert('Error', 'Task data is missing.');
      return;
    }
    
    // Show custom confirmation modal instead of Alert
    console.log('📋 Showing confirmation modal...');
    setShowApproveConfirm(true);
  };

  const handleConfirmApprove = async () => {
    if (!task) return;

    console.log('✅ User confirmed approval!');
    console.log('🎯 Starting proof approval...');
    console.log('  - Task ID:', task.id);
    console.log('  - Budget to transfer:', task.budget);
    console.log('  - Helper:', helperName);

    setIsProcessing(true);
    setShowApproveConfirm(false);

    try {
      console.log('📞 Calling approveTaskProof RPC function...');
      const result = await approveTaskProof(task.id);
      console.log('✅ Approval successful!', result);
      
      // Don't show alert or close - let the flow continue to TaskCompletionModal
      onApprove();
    } catch (error: any) {
      console.error('❌ Error approving proof:', error);
      console.error('Error details:', {
        message: error?.message,
        code: error?.code,
        details: error?.details,
        hint: error?.hint,
      });
      
      const errorMessage = error?.message || 'Failed to approve proof. Please try again.';
      Alert.alert('Error', errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRejectPress = () => {
    setShowRejectInput(true);
  };

  const handleRejectSubmit = async () => {
    if (!rejectionReason.trim()) {
      Alert.alert('Reason Required', 'Please provide a reason for requesting changes.');
      return;
    }

    if (!task) return;

    setIsProcessing(true);
    try {
      await rejectTaskProof(task.id, rejectionReason.trim());
      Alert.alert(
        'Changes Requested',
        'The helper has been notified and can resubmit the proof.'
      );
      onReject();
      setRejectionReason('');
      setShowRejectInput(false);
      onClose();
    } catch (error) {
      console.error('Error rejecting proof:', error);
      Alert.alert('Error', 'Failed to request changes. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    if (isProcessing) return;
    
    if (showRejectInput) {
      setShowRejectInput(false);
      setRejectionReason('');
    } else {
      onClose();
    }
  };

  if (!task || !task.proof_url) return null;

  const submittedDate = task.proof_submitted_at
    ? new Date(task.proof_submitted_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Recently';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaProvider>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={darkMode ? '#000' : '#ffffff'} translucent={false} />
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={handleClose} style={styles.closeButton} disabled={isProcessing}>
            <Ionicons name={showRejectInput ? 'arrow-back' : 'close'} size={24} color="#000" />
          </Pressable>
          <Text style={styles.headerTitle}>
            {showRejectInput ? 'Request Changes' : 'Review Proof'}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {showRejectInput ? (
          /* Rejection Input Screen */
          <View style={styles.rejectContainer}>
            <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
              <View style={styles.rejectInfo}>
                <Ionicons name="information-circle" size={24} color="#FF9500" />
                <Text style={styles.rejectInfoText}>
                  Explain what needs to be changed so the helper can resubmit improved proof.
                </Text>
              </View>

              <View style={styles.inputSection}>
                <Text style={styles.label}>REASON FOR CHANGES *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="E.g., Photo is blurry, need clearer shot of completed work..."
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={6}
                  value={rejectionReason}
                  onChangeText={setRejectionReason}
                  editable={!isProcessing}
                  maxLength={500}
                  autoFocus
                />
                <Text style={styles.characterCount}>{rejectionReason.length}/500</Text>
              </View>
            </ScrollView>

            <View style={[styles.bottomAction, { paddingBottom: 16 }]}>
              <Pressable
                style={[
                  styles.submitButton,
                  (!rejectionReason.trim() || isProcessing) && styles.submitButtonDisabled,
                ]}
                onPress={handleRejectSubmit}
                disabled={!rejectionReason.trim() || isProcessing}
              >
                {isProcessing ? (
                  <>
                    <ActivityIndicator color="#fff" />
                    <Text style={styles.submitButtonText}>Sending...</Text>
                  </>
                ) : (
                  <Text style={styles.submitButtonText}>Send Request</Text>
                )}
              </Pressable>
            </View>
          </View>
        ) : (
          /* Main Review Screen */
          <>
            <ScrollView style={styles.scrollView}>
              {/* Proof Image */}
              <View style={styles.imageContainer}>
                <Image source={{ uri: task.proof_url }} style={styles.proofImage} />
              </View>

              <View style={styles.content}>
                {/* Task Info */}
                <View style={styles.taskInfoCard}>
                  <Text style={styles.taskTitle}>{task.title}</Text>
                  <View style={styles.infoRow}>
                    <Ionicons name="person-outline" size={16} color="#666" />
                    <Text style={styles.infoText}>Submitted by {helperName}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Ionicons name="time-outline" size={16} color="#666" />
                    <Text style={styles.infoText}>{submittedDate}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <SuburnIcon size={20} />
                    <Text style={styles.budgetText}>{task.budget} subs</Text>
                  </View>
                </View>

                {/* Helper's Description */}
                {task.proof_description && (
                  <View style={styles.descriptionCard}>
                    <Text style={styles.label}>HELPER'S NOTES</Text>
                    <Text style={styles.description}>{task.proof_description}</Text>
                  </View>
                )}

                {/* Task Description for Reference */}
                <View style={styles.referenceCard}>
                  <Text style={styles.label}>ORIGINAL TASK DESCRIPTION</Text>
                  <Text style={styles.description}>{task.description}</Text>
                </View>
              </View>
            </ScrollView>

            {/* Bottom Action Buttons */}
            <View style={[styles.bottomAction, { paddingBottom: 16 }]}>
              <View style={styles.buttonRow}>
                <Pressable
                  style={[styles.actionButton, styles.rejectButton]}
                  onPress={handleRejectPress}
                  disabled={isProcessing}
                >
                  <Ionicons name="close-circle-outline" size={20} color="#FF3B30" />
                  <Text style={styles.rejectButtonText}>Request Changes</Text>
                </Pressable>
                <Pressable
                  style={[styles.actionButton, styles.approveButton]}
                  onPress={handleApprove}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={20} color="#fff" />
                      <Text style={styles.approveButtonText}>Approve</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          </>
        )}

        {/* Approve Confirmation Overlay */}
        {showApproveConfirm && (
          <View style={styles.confirmOverlay}>
            <View style={styles.confirmDialog}>
              <View style={styles.confirmHeader}>
                <Ionicons name="checkmark-circle" size={48} color="#4CAF50" />
                <Text style={styles.confirmTitle}>Approve Proof?</Text>
              </View>
              
              <Text style={styles.confirmMessage}>
                This will complete the task and transfer {task?.budget} credits to {helperName}.
              </Text>
              
              <Text style={styles.confirmWarning}>
                The chat will be deleted and this action cannot be undone.
              </Text>

              <View style={styles.confirmButtons}>
                <Pressable
                  style={[styles.confirmButton, styles.confirmCancelButton]}
                  onPress={() => {
                    console.log('❌ User cancelled approval');
                    setShowApproveConfirm(false);
                  }}
                >
                  <Text style={styles.confirmCancelText}>Cancel</Text>
                </Pressable>
                
                <Pressable
                  style={[styles.confirmButton, styles.confirmApproveButton]}
                  onPress={handleConfirmApprove}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text
  style={styles.confirmApproveText}
  numberOfLines={1}
  adjustsFontSizeToFit
>Approve & Transfer</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        )}
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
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
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    width: '100%',
    height: 400,
    backgroundColor: '#000',
  },
  proofImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  content: {
    padding: 16,
  },
  taskInfoCard: {
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 16,
  },
  taskTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
  },
  budgetText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  descriptionCard: {
    padding: 16,
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    marginBottom: 16,
  },
  referenceCard: {
    padding: 16,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
  },
  bottomAction: {
    paddingTop: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  rejectButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  rejectButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FF3B30',
  },
  approveButton: {
    backgroundColor: '#4CAF50',
  },
  approveButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  rejectContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  rejectInfo: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    marginBottom: 24,
  },
  rejectInfoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: '#F57C00',
  },
  inputSection: {
    marginBottom: 24,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#000',
    minHeight: 150,
    textAlignVertical: 'top',
  },
  characterCount: {
    marginTop: 8,
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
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
  confirmOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  confirmDialog: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  confirmHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  confirmTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginTop: 12,
  },
  confirmMessage: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 22,
  },
  confirmWarning: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelButton: {
    backgroundColor: '#f5f5f5',
  },
  confirmCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  confirmApproveButton: {
    flex: 1,
  backgroundColor: "#4CAF50",
  borderRadius: 14,
  justifyContent: "center",
  alignItems: "center",
  paddingVertical: 14,
  paddingHorizontal: 10
  },
confirmApproveText: {
  fontSize: 15,
  fontWeight: "700",
  color: "#fff",
  textAlign: "center",
  flexShrink: 1,
}
});
