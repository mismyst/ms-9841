import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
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
  proof_status?: string | null;
  status?: string;
}

interface TaskCompletionModalProps {
  visible: boolean;
  task: Task | null;
  onClose: () => void;
  onPaymentComplete: (helperName: string) => void;
}

export default function TaskCompletionModal({
  visible,
  task,
  onClose,
  onPaymentComplete,
}: TaskCompletionModalProps) {
  const { darkMode } = useTheme();
  const [helperName, setHelperName] = useState('Unknown');
  const [helperRating, setHelperRating] = useState<number | null>(null);
  const [helperTotalRatings, setHelperTotalRatings] = useState(0);

  useEffect(() => {
    if (task?.applicant_id) {
      fetchHelperDetails();
    }
  }, [task?.applicant_id]);

  const fetchHelperDetails = async () => {
    if (!task?.applicant_id) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('first_name, last_name, average_rating, total_ratings')
        .eq('id', task.applicant_id)
        .single();

      if (error) throw error;
      if (data) {
        setHelperName(`${data.first_name} ${data.last_name}`);
        setHelperRating(data.average_rating);
        setHelperTotalRatings(data.total_ratings || 0);
      }
    } catch (error) {
      console.error('Error fetching helper details:', error);
    }
  };

  const handleClearPayment = async () => {
    console.log('=== Clear Payment Clicked ===');
    console.log('Task:', task);
    console.log('Task ID:', task?.id);
    console.log('Applicant ID:', task?.applicant_id);
    console.log('Helper Name:', helperName);
    console.log('Budget:', task?.budget);
    
    if (!task || !task.applicant_id) {
      console.log('ERROR: Task information is incomplete!');
      return;
    }

    // Credits were already transferred by approve_task_proof RPC
    // Just proceed to payment success modal
    console.log('Proceeding to payment success modal (credits already transferred)...');
    onPaymentComplete(helperName);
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
      <SafeAreaProvider>
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
          <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={darkMode ? '#000' : '#ffffff'} translucent={false} />
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Ionicons name="arrow-back" size={28} color="#000" />
          </Pressable>
          <Text style={styles.headerTitle}>{task.title}</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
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
            {/* Title and Date */}
            <Text style={styles.taskTitle}>{task.title}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.taskDate}>{formatDate(task.created_at)}</Text>
              <Text style={styles.taskId}>#{task.id.substring(0, 8)}</Text>
              <Text style={styles.taskDuration}>30mins</Text>
            </View>

            {/* Status */}
            <View style={styles.statusSection}>
              <Text style={styles.label}>STATUS</Text>
              <View style={styles.statusBadge}>
                <View style={styles.greenDot} />
                <Text style={styles.statusText}>COMPLETED</Text>
              </View>
            </View>

            {/* Task Budget */}
            <View style={styles.budgetSection}>
              <Text style={styles.label}>TASK BUDGET</Text>
              <View style={styles.budgetRow}>
                <View style={styles.subsIcon}>
                  <Ionicons name="gift" size={20} color="#000" />
                </View>
                <Text style={styles.budgetAmount}>{task.budget} subs</Text>
              </View>
              <Text style={styles.budgetSubtext}>Max Subs = ₹100</Text>
            </View>

            {/* Assigned To */}
            <View style={styles.assignedSection}>
              <Text style={styles.label}>ASSIGNED TO</Text>
              <View style={styles.assignedRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(helperName)}</Text>
                </View>
                <View style={styles.helperInfo}>
                  <Text style={styles.helperName}>{helperName}</Text>
                  <View style={styles.verifiedBadge}>
                    <Ionicons name="checkmark-circle" size={14} color="#4CAF50" />
                    <Text style={styles.verifiedText}>Verified Student</Text>
                  </View>
                  {helperRating !== null && helperRating > 0 && (
                    <View style={styles.ratingRow}>
                      <Text style={styles.ratingText}>Rated {helperRating.toFixed(1)}</Text>
                      <View style={styles.starsRow}>
                        {renderStars(helperRating)}
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Description */}
            <View style={styles.descriptionSection}>
              <Text style={styles.label}>DESCRIPTION</Text>
              <Text style={styles.description}>{task.description}</Text>
            </View>
          </View>
        </ScrollView>

        {/* Bottom Action Button */}
        <View style={styles.bottomAction}>
          <Pressable
            style={styles.paymentButton}
            onPress={handleClearPayment}
          >
            <Text style={styles.paymentButtonText}>Clear Payment</Text>
          </Pressable>
        </View>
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
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  scrollView: {
    flex: 1,
  },
  imageSection: {
    width: '100%',
    height: 200,
    backgroundColor: '#F5F5F5',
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
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  taskDate: {
    fontSize: 13,
    color: '#666',
  },
  taskId: {
    fontSize: 13,
    color: '#666',
  },
  taskDuration: {
    fontSize: 13,
    color: '#666',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  statusSection: {
    marginBottom: 20,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    color: '#4CAF50',
  },
  budgetSection: {
    marginBottom: 20,
  },
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  subsIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#CFF56A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  budgetAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000',
  },
  budgetSubtext: {
    fontSize: 13,
    color: '#666',
    marginLeft: 40,
  },
  assignedSection: {
    marginBottom: 20,
  },
  assignedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
  helperInfo: {
    flex: 1,
  },
  helperName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000',
    marginBottom: 4,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  verifiedText: {
    fontSize: 12,
    color: '#4CAF50',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  descriptionSection: {
    marginBottom: 20,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#333',
  },
  bottomAction: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  paymentButton: {
    backgroundColor: '#000',
    paddingVertical: 18,
    borderRadius: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  paymentButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
  },
});
