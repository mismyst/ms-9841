import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import ProofSubmissionModal from './ProofSubmissionModal';
import SuburnIcon from './SuburnIcon';
interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  budget: number;
  location: string;
  created_at: string;
  user_id: string;
  creator_name?: string;
  application_status?: string | null;
  applicant_id?: string | null;
  proof_url?: string;
  proof_status?: string | null;
  proof_description?: string;
  rejection_reason?: string;
  proof_submitted_at?: string;
}

interface AcceptedTaskModalProps {
  visible: boolean;
  task: Task | null;
  onClose: () => void;
  isCreator?: boolean;
  currentUserId?: string;
  onNavigateToChat?: (taskId: string) => void;
  onMarkComplete?: (taskId: string) => Promise<void>;
  onRefreshTasks?: () => void;
  helperName?: string;
  helperRating?: number;
}

export default function AcceptedTaskModal({
  visible,
  task,
  onClose,
  isCreator = false,
  currentUserId,
  onNavigateToChat,
  onMarkComplete,
  onRefreshTasks,
  helperName = 'Helper',
  helperRating = 0,
}: AcceptedTaskModalProps) {
  const { darkMode } = useTheme();
  const [creatorName, setCreatorName] = useState('Unknown');
  const [isCompleting, setIsCompleting] = useState(false);
  const [showProofSubmissionModal, setShowProofSubmissionModal] = useState(false);
  const [localTask, setLocalTask] = useState<Task | null>(task);
  useEffect(() => {
    setLocalTask(task);
  }, [task]);

  const refreshLocalTask = async () => {
    if (!task?.id) return;
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', task.id)
      .single();
    if (data) setLocalTask(data);
  };

  useEffect(() => {
    if (task?.user_id) {
      fetchCreatorName();
    }
    if (!task) {
      console.log('⚠️ AcceptedTaskModal - No task data received!');
    }
  }, [task?.user_id, task]);

  const fetchCreatorName = async () => {
    if (!task?.user_id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('first_name, last_name')
        .eq('id', task.user_id)
        .single();

      if (error) throw error;
      if (data) {
        setCreatorName(`${data.first_name} ${data.last_name}`);
      }
    } catch (error) {
      console.error('Error fetching creator name:', error);
    }
  };

  const handleChatPress = () => {
    if (task && onNavigateToChat) {
      onNavigateToChat(task.id);
      onClose(); // Close modal before navigating
    }
  };

  const handleSubmitProofPress = () => {
    setShowProofSubmissionModal(true);
  };

  const handleProofSubmissionSuccess = async () => {
    // Re-fetch this task so the proof image shows immediately
    await refreshLocalTask();
    // Also refresh parent list
    if (onRefreshTasks) {
      onRefreshTasks();
    }
  };

  const handleMarkCompletePress = () => {
    if (!task) return;

    Alert.alert(
      'Mark Task Complete',
      'Are you sure you want to mark this task as complete? The chat history will be deleted permanently.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Complete',
          style: 'destructive',
          onPress: async () => {
            if (onMarkComplete) {
              setIsCompleting(true);
              try {
                await onMarkComplete(task.id);
                onClose();
              } catch (error) {
                console.error('Error marking complete:', error);
              } finally {
                setIsCompleting(false);
              }
            }
          },
        },
      ]
    );
  };

  if (!localTask) return null;

  const getInitials = (name: string) => {
    const names = name.trim().split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaProvider>
        <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
          <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={darkMode ? '#000' : '#ffffff'} translucent={false} />
      <View style={styles.container}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header with Back Arrow + Title */}
          <View style={styles.titleHeader}>
            <Pressable onPress={onClose} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color="#000" />
            </Pressable>
            <View style={styles.titleMeta}>
              <Text style={styles.taskTitle}>{localTask.title}</Text>
              <Text style={styles.taskDate}>
                {formatDate(localTask.created_at)}  •  #{localTask.id.substring(0, 8).toUpperCase()}  •  30mins
              </Text>
            </View>
          </View>

          {/* Task Image Section */}
          <View style={styles.imageSection}>
            <View style={styles.imageBorder}>
              {localTask.proof_url ? (
                <Image 
                  source={{ uri: localTask.proof_url }} 
                  style={styles.proofImage}
                  resizeMode="cover"
                />
              ) : (
                <Image
                  source={require('../assets/images/taskplace.png')}
                  style={styles.proofImage}
                  resizeMode="cover"
                />
              )}
            </View>
          </View>

          {/* Task Info Card */}
          <View style={styles.infoCard}>
            {/* Status + Task Budget Row */}
            <View style={styles.statusBudgetRow}>
              {/* Status */}
              <View style={styles.statusCol}>
                <Text style={styles.label}>STATUS</Text>
              {localTask.proof_status === 'pending_review' ? (
                  <View style={styles.statusBadge}>
                    <View style={styles.orangeDot} />
                    <Text style={[styles.statusText, { color: '#FF9500' }]}>AWAITING REVIEW</Text>
                  </View>
                ) : localTask.proof_status === 'revision_required' ? (
                  <View style={styles.statusBadge}>
                    <View style={styles.redDot} />
                    <Text style={[styles.statusText, { color: '#FF3B30' }]}>CHANGES REQUESTED</Text>
                  </View>
                ) : (
                  <View style={styles.statusBadge}>
                    <View style={styles.orangeDot} />
                    <Text style={[styles.statusText, { color: '#FF9500' }]}>IN PROGRESS</Text>
                  </View>
                )}
              </View>

              {/* Task Budget */}
              <View style={styles.budgetCol}>
                <Text style={styles.label}>TASK BUDGET</Text>
                <View style={styles.earningRow}>
                  <SuburnIcon size={28} />
                  <View>
                    <Text style={styles.earningAmount}>{localTask.budget} subs</Text>
                    <Text style={styles.earningSubtext}>100 subs ≈ ₹100</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Assigned To section (Creator view) */}
            {isCreator && (
              <View style={styles.assignedSection}>
                <Text style={styles.label}>ASSIGNED TO</Text>
                <View style={styles.assignedCard}>
                  <View style={styles.assignedLeft}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{getInitials(helperName)}</Text>
                    </View>
                    <View>
                      <Text style={styles.assignedName}>{helperName}</Text>
                      <Text style={styles.assignedVerified}>Verified Student</Text>
                    </View>
                  </View>
                  <View style={styles.ratingBox}>
                    <Text style={styles.ratingLabel}>Rated {helperRating > 0 ? helperRating.toFixed(1) : 'N/A'}</Text>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Ionicons
                          key={star}
                          name={star <= Math.floor(helperRating) ? 'star' : star <= helperRating + 0.5 ? 'star-half' : 'star-outline'}
                          size={14}
                          color={star <= Math.ceil(helperRating) ? '#FFB300' : '#D0D0D0'}
                        />
                      ))}
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* Task By (Helper view) */}
            {!isCreator && (
              <View style={styles.creatorSection}>
                <Text style={styles.label}>TASK BY</Text>
                <View style={styles.creatorRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{getInitials(creatorName)}</Text>
                  </View>
                  <View style={styles.creatorInfo}>
                    <Text style={styles.creatorName}>{creatorName}</Text>
                    <Text style={styles.verifiedText}>Verified Student</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Description */}
            <View style={styles.descriptionSection}>
              <Text style={styles.label}>DESCRIPTION</Text>
              <Text style={styles.description}>{localTask.description}</Text>
            </View>

            {/* Additional Instructions */}
            <View style={styles.instructionsSection}>
              <Text style={styles.label}>ADDITIONAL INSTRUCTIONS</Text>
              <Text style={styles.instructionsText}>NONE</Text>
            </View>

            {/* Rejection Reason (for helper view only) */}
            {!isCreator && localTask.proof_status === 'revision_required' && localTask.rejection_reason && (
              <View style={styles.rejectionSection}>
                <Text style={styles.label}>CHANGES REQUESTED</Text>
                <View style={styles.rejectionBox}>
                  <Ionicons name="warning" size={20} color="#FF3B30" />
                  <Text style={styles.rejectionText}>{localTask.rejection_reason}</Text>
                </View>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Bottom Action Buttons */}
        <View style={styles.bottomAction}>
          <View style={styles.buttonRow}>
            {isCreator ? (
              <>
                {localTask.proof_status === 'pending_review' ? (
                  <Pressable 
                    style={[styles.actionButton, styles.checkProofButton]}
                    onPress={onClose}
                  >
                    <Text style={styles.checkProofButtonText}>Check Proof</Text>
                  </Pressable>
                ) : (
                  <Pressable 
                    style={[styles.actionButton, styles.awaitingButton]}
                    disabled
                  >
                    <Text style={styles.awaitingButtonText}>Awaiting Proof</Text>
                  </Pressable>
                )}
                <Pressable 
                  style={[styles.actionButton, styles.chatButton]}
                  onPress={handleChatPress}
                >
                  <Text style={styles.chatButtonText}>Chat with Helper</Text>
                  <Ionicons name="chatbubble-outline" size={18} color="#000" />
                </Pressable>
              </>
            ) : (
              <>
                {localTask.proof_status === 'pending_review' ? (
                  <Pressable style={[styles.actionButton, styles.pendingButton]} disabled>
                    <View style={styles.pendingDot} />
                    <Text style={styles.pendingButtonText}>Proof Under Review</Text>
                  </Pressable>
                ) : (
                  <Pressable 
                    style={[styles.actionButton, styles.startButton]}
                    onPress={handleSubmitProofPress}
                  >
                    <Text style={styles.startButtonText}>
                      {localTask.proof_status === 'revision_required' ? 'Resubmit Proof' : 'Submit Proof'}
                    </Text>
                  </Pressable>
                )}
                <Pressable 
                  style={[styles.actionButton, styles.chatButton]}
                  onPress={handleChatPress}
                >
                  <Text style={styles.chatButtonText}>Chat with Creator</Text>
                  <Ionicons name="chatbubble-outline" size={18} color="#000" />
                </Pressable>
              </>
            )}
          </View>
        </View>
      </View>
        </SafeAreaView>
      </SafeAreaProvider>

      {/* Proof Submission Modal */}
      {!isCreator && currentUserId && (
        <ProofSubmissionModal
          visible={showProofSubmissionModal}
          task={localTask}
          currentUserId={currentUserId}
          onClose={() => setShowProofSubmissionModal(false)}
          onSuccess={handleProofSubmissionSuccess}
        />
      )}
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
  scrollView: {
    flex: 1,
  },
  titleHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 12,
  },
  backButton: {
    padding: 4,
    marginTop: 2,
  },
  titleMeta: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#000',
    marginBottom: 4,
  },
  taskDate: {
    fontSize: 13,
    color: '#888',
  },
  imageSection: {
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 20,
  },
  imageBorder: {
    borderWidth: 2,
    borderColor: '#4FC3F7',
    borderRadius: 16,
    overflow: 'hidden',
    height: 200,
    backgroundColor: '#F5F5F5',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  proofImage: {
    width: '100%',
    height: '100%',
  },
  infoCard: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  statusBudgetRow: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  statusCol: {
    flex: 1,
  },
  budgetCol: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  orangeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF9500',
  },
  redDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B30',
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  earningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  earningAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  earningSubtext: {
    fontSize: 11,
    color: '#888',
  },
  assignedSection: {
    marginBottom: 24,
  },
  assignedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAFAFA',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  assignedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  assignedName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
  },
  assignedVerified: {
    fontSize: 11,
    color: '#888',
    marginTop: 2,
  },
  ratingBox: {
    alignItems: 'flex-end',
  },
  ratingLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  creatorSection: {
    marginBottom: 24,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1976D2',
  },
  creatorInfo: {
    flex: 1,
  },
  creatorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    marginBottom: 2,
  },
  verifiedText: {
    fontSize: 11,
    color: '#888',
  },
  descriptionSection: {
    marginBottom: 24,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
  },
  instructionsSection: {
    marginBottom: 20,
  },
  instructionsText: {
    fontSize: 15,
    color: '#666',
  },
  bottomAction: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 16,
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
  awaitingButton: {
    backgroundColor: '#FFA500',
  },
  awaitingButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  checkProofButton: {
    backgroundColor: '#000',
  },
  checkProofButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  startButton: {
    backgroundColor: '#000',
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  chatButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  chatButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  rejectionSection: {
    marginBottom: 20,
  },
  rejectionBox: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: '#FFF5F5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFE5E5',
  },
  rejectionText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: '#FF3B30',
  },
  pendingButton: {
    backgroundColor: '#F5F5F5',
  },
  pendingButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  pendingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF9500',
  },
});
