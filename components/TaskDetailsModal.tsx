import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Dimensions,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import SuburnIcon from './SuburnIcon';

const { width } = Dimensions.get('window');

interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  budget: number;
  location: string;
  created_at: string;
  creator_name: string;
  application_status?: string | null;
  user_id?: string;
  user_has_applied?: boolean;
}

interface TaskDetailsModalProps {
  visible: boolean;
  task: Task | null;
  onClose: () => void;
  onApply?: () => void;
  isApplying?: boolean;
  userCredits?: number;
  isOwner?: boolean;
}

export default function TaskDetailsModal({
  visible,
  task,
  onClose,
  onApply,
  isApplying = false,
  userCredits = 0,
  isOwner = false,
}: TaskDetailsModalProps) {
  const { darkMode } = useTheme();
  if (!task) return null;

  const getInitials = (name: string) => {
    const names = name.trim().split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes}mins`;
    } else if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)}h`;
    } else {
      return `${Math.floor(diffInMinutes / 1440)}d`;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  console.log('TaskDetailsModal - task.user_has_applied:', task.user_has_applied, 'task.application_status:', task.application_status);
  const isApplied = task.user_has_applied === true;
  const canAfford = userCredits >= task.budget;
  const statusLabel = isOwner ? 'OPEN' : isApplied ? 'APPLIED' : 'IN PROGRESS';
  const statusColor = isOwner ? '#4CAF50' : isApplied ? '#2196F3' : '#FF9500';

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
              <Text style={styles.taskTitle}>{task.title}</Text>
              <Text style={styles.taskDate}>
                {formatDate(task.created_at)}  •  #{task.id.substring(0, 8).toUpperCase()}  •  30mins
              </Text>
            </View>
          </View>

          {/* Task Image Section */}
          <View style={styles.imageSection}>
            <View style={styles.imageBorder}>
              <Image
                source={require('../assets/images/taskplace.png')}
                style={styles.imagePlaceholder}
                resizeMode="cover"
              />
            </View>
          </View>

          {/* Task Info Card */}
          <View style={styles.infoCard}>
            {/* Task By + Earning Row */}
            <View style={styles.taskByEarningRow}>
              {/* Task By */}
              <View style={styles.taskByCol}>
                <Text style={styles.label}>TASK BY</Text>
                <View style={styles.creatorRow}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{getInitials(task.creator_name)}</Text>
                  </View>
                  <View>
                    <Text style={styles.creatorName}>{task.creator_name}</Text>
                    <Text style={styles.verifiedText}>Verified Student</Text>
                  </View>
                </View>
              </View>

              {/* Earning */}
              <View style={styles.earningCol}>
                <Text style={styles.label}>EARNING</Text>
                <View style={styles.earningRow}>
                  <SuburnIcon size={28} />
                  <View>
                    <Text style={styles.earningAmount}>{task.budget} subs</Text>
                    <Text style={styles.earningSubtext}>100 subs ≈ ₹100</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Status */}
            <View style={styles.statusSection}>
              <Text style={styles.label}>STATUS</Text>
              <View style={styles.statusBadge}>
                <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                <Text style={[styles.statusText, { color: statusColor }]}>
                  {statusLabel}
                </Text>
              </View>
            </View>

            {/* Description */}
            <View style={styles.descriptionSection}>
              <Text style={styles.label}>DESCRIPTION</Text>
              <Text style={styles.description}>{task.description}</Text>
            </View>

            {/* Additional Instructions */}
            <View style={styles.instructionsSection}>
              <Text style={styles.label}>ADDITIONAL INSTRUCTIONS</Text>
              <Text style={styles.instructionsText}>NONE</Text>
            </View>
          </View>
        </ScrollView>

        {/* Bottom Action Button */}
        <View style={styles.bottomAction}>
          {isOwner ? (
            <Pressable style={[styles.actionButton, styles.ownerButton]} disabled>
              <Ionicons name="person-outline" size={18} color="#4CAF50" />
              <Text style={[styles.actionButtonText, styles.ownerButtonText]}>
                You posted this task
              </Text>
            </Pressable>
          ) : isApplied ? (
            <Pressable style={[styles.actionButton, styles.appliedButton]} disabled>
              <Text style={[styles.actionButtonText, styles.appliedButtonText]}>
                Awaiting creator's response
              </Text>
            </Pressable>
          ) : (
            <Pressable
              style={[styles.actionButton, (isApplying || !canAfford) && styles.disabledButton]}
              onPress={onApply}
              disabled={isApplying || !canAfford}
            >
              <Text style={[styles.actionButtonText, !canAfford && styles.disabledButtonText]}>
                {!canAfford 
                  ? `Insufficient credits (need ${task.budget})`
                  : isApplying 
                  ? 'Applying...' 
                  : `Apply for ${task.budget} subs`}
              </Text>
              {!isApplying && canAfford && (
                <View style={styles.arrowCircle}>
                  <Ionicons name="arrow-forward" size={20} color="#000" />
                </View>
              )}
            </Pressable>
          )}
        </View>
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
    width: '100%',
    height: '100%',
  },
  infoCard: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  taskByEarningRow: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  taskByCol: {
    flex: 1,
  },
  earningCol: {
    flex: 1,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1976D2',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  creatorName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#000',
  },
  verifiedText: {
    fontSize: 11,
    color: '#888',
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
  statusSection: {
    marginBottom: 24,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2196F3',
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
  actionButton: {
    backgroundColor: '#000',
    paddingVertical: 16,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  arrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#CFF56A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  appliedButton: {
    backgroundColor: '#E0E0E0',
  },
  appliedButtonText: {
    color: '#666',
  },
  ownerButton: {
    backgroundColor: '#F1F8E9',
    borderWidth: 1.5,
    borderColor: '#C5E1A5',
    gap: 8,
  },
  ownerButtonText: {
    color: '#4CAF50',
    fontWeight: '700',
  },
  disabledButton: {
    backgroundColor: '#E0E0E0',
    opacity: 0.7,
  },
  disabledButtonText: {
    color: '#666',
  },
});
