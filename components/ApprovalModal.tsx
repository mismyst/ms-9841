import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';

interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  budget: number;
  location: string;
  created_at: string;
  user_id: string;
  applicant_id?: string | null;
  application_status?: string | null;
}

interface ApprovalModalProps {
  visible: boolean;
  task: Task | null;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
  isProcessing?: boolean;
}

export default function ApprovalModal({
  visible,
  task,
  onClose,
  onApprove,
  onReject,
  isProcessing = false,
}: ApprovalModalProps) {
  const insets = useSafeAreaInsets();
  const [applicantName, setApplicantName] = useState('Unknown');
  const [applicantRating, setApplicantRating] = useState<number | null>(null);
  const [applicantTotalRatings, setApplicantTotalRatings] = useState(0);

  useEffect(() => {
    if (task?.applicant_id) {
      fetchApplicantName();
    }
  }, [task?.applicant_id]);

  const fetchApplicantName = async () => {
    if (!task?.applicant_id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('first_name, last_name, average_rating, total_ratings')
        .eq('id', task.applicant_id)
        .single();

      if (error) throw error;
      if (data) {
        setApplicantName(`${data.first_name} ${data.last_name}`);
        setApplicantRating(data.average_rating);
        setApplicantTotalRatings(data.total_ratings || 0);
      }
    } catch (error) {
      console.error('Error fetching applicant name:', error);
    }
  };

  if (!task) return null;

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

  const renderStars = (rating: number) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < fullStars; i++) {
      stars.push(
        <Ionicons key={`star-${i}`} name="star" size={14} color="#FFD700" />
      );
    }
    if (hasHalfStar) {
      stars.push(
        <Ionicons key="star-half" name="star-half" size={14} color="#FFD700" />
      );
    }
    const remainingStars = 5 - Math.ceil(rating);
    for (let i = 0; i < remainingStars; i++) {
      stars.push(
        <Ionicons key={`star-empty-${i}`} name="star-outline" size={14} color="#FFD700" />
      );
    }
    return stars;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Ionicons name="arrow-back" size={28} color="#000" />
          </Pressable>
          <Text style={styles.headerTitle}>Review Application</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Alert Banner */}
          <View style={styles.alertBanner}>
            <Ionicons name="information-circle" size={20} color="#2196F3" />
            <Text style={styles.alertText}>
              Someone has applied for your task. Review and approve to earn credits.
            </Text>
          </View>

          {/* Task Image Section */}
          <View style={styles.imageSection}>
            <Image
              source={require('../assets/images/taskplace.png')}
              style={styles.imagePlaceholder}
              resizeMode="cover"
            />
          </View>

          {/* Task Info Card */}
          <View style={styles.infoCard}>
            {/* Title */}
            <Text style={styles.taskTitle}>{task.title}</Text>

            {/* Applicant Info */}
            <View style={styles.applicantSection}>
              <Text style={styles.label}>APPLICANT</Text>
              <View style={styles.applicantRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(applicantName)}</Text>
                </View>
                <View style={styles.applicantInfo}>
                  <Text style={styles.applicantName}>{applicantName}</Text>
                  <View style={styles.verifiedBadge}>
                    <Ionicons name="checkmark-circle" size={14} color="#4CAF50" />
                    <Text style={styles.verifiedText}>Verified Student</Text>
                  </View>
                  {applicantRating !== null && applicantRating !== undefined && applicantRating > 0 && (
                    <View style={styles.ratingContainer}>
                      <Text style={styles.ratingText}>Rated {applicantRating.toFixed(1)}</Text>
                      <View style={styles.starsContainer}>
                        {renderStars(applicantRating)}
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Earning Section */}
            <View style={styles.earningSection}>
              <Text style={styles.label}>YOU WILL EARN</Text>
              <View style={styles.earningRow}>
                <View style={styles.subsIcon}>
                  <Ionicons name="gift" size={20} color="#000" />
                </View>
                <Text style={styles.earningAmount}>+{task.budget} subs</Text>
                <Text style={styles.earningSubtext}>100 subs = ₹100</Text>
              </View>
            </View>

            {/* Status */}
            <View style={styles.statusSection}>
              <Text style={styles.label}>STATUS</Text>
              <View style={styles.statusBadge}>
                <View style={styles.orangeDot} />
                <Text style={styles.statusText}>AWAITING YOUR APPROVAL</Text>
              </View>
            </View>

            {/* Description */}
            <View style={styles.descriptionSection}>
              <Text style={styles.label}>DESCRIPTION</Text>
              <Text style={styles.description}>{task.description}</Text>
            </View>

            {/* Meta Info */}
            <View style={styles.metaSection}>
              <View style={styles.metaRow}>
                <Ionicons name="calendar-outline" size={16} color="#666" />
                <Text style={styles.metaText}>Posted: {formatDate(task.created_at)}</Text>
              </View>
              <View style={styles.metaRow}>
                <Ionicons name="location-outline" size={16} color="#666" />
                <Text style={styles.metaText}>{task.location}</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Bottom Action Buttons */}
        <View style={[styles.bottomAction, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.buttonRow}>
            <Pressable
              style={[styles.actionButton, styles.rejectButton]}
              onPress={onReject}
              disabled={isProcessing}
            >
              <Text style={styles.rejectButtonText}>
                {isProcessing ? 'Processing...' : 'Reject'}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.actionButton, styles.approveButton, isProcessing && styles.disabledButton]}
              onPress={onApprove}
              disabled={isProcessing}
            >
              <Text style={styles.approveButtonText}>
                {isProcessing ? 'Processing...' : 'Approve & Earn'}
              </Text>
              {!isProcessing && (
                <View style={styles.arrowCircle}>
                  <Ionicons name="checkmark" size={20} color="#000" />
                </View>
              )}
            </Pressable>
          </View>
        </View>
      </View>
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
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  scrollView: {
    flex: 1,
  },
  alertBanner: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
  },
  alertText: {
    flex: 1,
    fontSize: 13,
    color: '#1976D2',
    lineHeight: 18,
  },
  imageSection: {
    width: '100%',
    height: 200,
    backgroundColor: '#F5F5F5',
    marginTop: 16,
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
  },
  infoCard: {
    padding: 20,
  },
  taskTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#000',
    marginBottom: 20,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  applicantSection: {
    marginBottom: 20,
  },
  applicantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1976D2',
  },
  applicantInfo: {
    flex: 1,
  },
  applicantName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verifiedText: {
    fontSize: 12,
    color: '#4CAF50',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
  },
  earningSection: {
    marginBottom: 20,
  },
  earningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subsIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#CFF56A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  earningAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#4CAF50',
  },
  earningSubtext: {
    fontSize: 13,
    color: '#666',
  },
  statusSection: {
    marginBottom: 20,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orangeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF9800',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FF9800',
  },
  descriptionSection: {
    marginBottom: 20,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
  },
  metaSection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 14,
    color: '#666',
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
    borderColor: '#E0E0E0',
  },
  rejectButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  approveButton: {
    backgroundColor: '#000',
  },
  approveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  arrowCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#CFF56A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.7,
  },
});
