import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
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

interface Application {
  id: string;
  applicant_id: string;
  status: 'pending' | 'approved' | 'rejected';
  applied_at: string;
  applicant_name: string;
  applicant_email: string;
  source?: 'old_system' | 'new_system';
  average_rating?: number | null;
  total_ratings?: number;
}

interface Task {
  id: string;
  title: string;
  description: string;
  budget: number;
  location: string;
  created_at: string;
}

interface ApplicationsListModalProps {
  visible: boolean;
  task: Task | null;
  onClose: () => void;
  onRefresh?: () => void;
}

export default function ApplicationsListModal({
  visible,
  task,
  onClose,
  onRefresh,
}: ApplicationsListModalProps) {
  const { darkMode } = useTheme();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    if (visible && task?.id) {
      fetchApplications();
    }
  }, [visible, task?.id]);

  useEffect(() => {
    console.log('Applications state updated:', applications.length, 'total applications');
    applications.forEach((app, idx) => {
      console.log(`  ${idx + 1}. ${app.applicant_name} - ${app.status}`);
    });
  }, [applications]);

  const fetchApplications = async () => {
    if (!task?.id) return;

    setLoading(true);
    try {
      console.log('=== Fetching Applications ===');
      console.log('Task ID:', task.id);
      console.log('Task Title:', task.title);
      
      // Fetch from new task_applications table
      const { data: newApps, error: newError } = await supabase
        .from('task_applications')
        .select(`
          id,
          applicant_id,
          status,
          applied_at,
          profiles:applicant_id (
            first_name,
            last_name,
            email,
            average_rating,
            total_ratings
          )
        `)
        .eq('task_id', task.id)
        .order('applied_at', { ascending: false });

      console.log('New system applications:', newApps);
      console.log('New system error:', newError);

      if (newError) throw newError;

      // Also check old system (tasks.applicant_id) for backward compatibility
      const { data: oldSystemTask, error: oldError } = await supabase
        .from('tasks')
        .select('applicant_id, application_status, applied_at')
        .eq('id', task.id)
        .single();

      console.log('Old system task data:', oldSystemTask);
      console.log('Old system error:', oldError);

      let allApplications: any[] = [];

      // Add applications from new system
      if (newApps) {
        allApplications = newApps.map((app: any) => ({
          id: app.id,
          applicant_id: app.applicant_id,
          status: app.status,
          applied_at: app.applied_at,
          applicant_name: app.profiles
            ? `${app.profiles.first_name} ${app.profiles.last_name}`
            : 'Unknown',
          applicant_email: app.profiles?.email || '',
          source: 'new_system',
          average_rating: app.profiles?.average_rating || null,
          total_ratings: app.profiles?.total_ratings || 0,
        }));
      }

      // Add application from old system if it exists and not already in new system
      if (oldSystemTask?.applicant_id) {
        const alreadyExists = allApplications.some(
          app => app.applicant_id === oldSystemTask.applicant_id
        );

        if (!alreadyExists) {
          console.log('Found old system application, fetching applicant profile...');
          
          // Fetch applicant profile separately
          const { data: applicantProfile } = await supabase
            .from('profiles')
            .select('first_name, last_name, email, average_rating, total_ratings')
            .eq('id', oldSystemTask.applicant_id)
            .single();

          allApplications.push({
            id: `old-${oldSystemTask.applicant_id}`, // Temporary ID
            applicant_id: oldSystemTask.applicant_id,
            status: oldSystemTask.application_status === 'accepted' ? 'approved' : 
                    oldSystemTask.application_status === 'rejected' ? 'rejected' : 'pending',
            applied_at: oldSystemTask.applied_at || new Date().toISOString(),
            applicant_name: applicantProfile
              ? `${applicantProfile.first_name} ${applicantProfile.last_name}`
              : 'Unknown',
            applicant_email: applicantProfile?.email || '',
            source: 'old_system',
            average_rating: applicantProfile?.average_rating || null,
            total_ratings: applicantProfile?.total_ratings || 0,
          });
        }
      }

      // Sort by applied_at
      allApplications.sort((a, b) => 
        new Date(b.applied_at).getTime() - new Date(a.applied_at).getTime()
      );

      console.log('Combined applications:', allApplications);
      console.log('Total applications count:', allApplications.length);
      console.log('==============================');

      setApplications(allApplications);
    } catch (error) {
      console.error('Error fetching applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (application: Application) => {
    if (!task) return;

    setProcessingId(application.id);
    try {
      // Check if this is from old system or new system
      const isOldSystem = application.source === 'old_system' || application.id.startsWith('old-');

      if (!isOldSystem) {
        // Update application status in new system
        const { error: appError } = await supabase
          .from('task_applications')
          .update({
            status: 'approved',
            responded_at: new Date().toISOString(),
          })
          .eq('id', application.id);

        if (appError) throw appError;
      } else {
        console.log('Approving old system application, migrating to new system');
        // Migrate to new system
        const { error: insertError } = await supabase
          .from('task_applications')
          .insert({
            task_id: task.id,
            applicant_id: application.applicant_id,
            status: 'approved',
            applied_at: application.applied_at,
            responded_at: new Date().toISOString(),
          });
        
        if (insertError && insertError.code !== '23505') { // Ignore duplicate errors
          throw insertError;
        }
      }

      // Update task status
      const currentUser = await supabase.auth.getUser();
      const giverId = currentUser.data.user?.id;

      const { error: taskError } = await supabase
        .from('tasks')
        .update({
          status: 'in_progress',
          applicant_id: application.applicant_id,
          application_status: 'accepted',
        })
        .eq('id', task.id);

      if (taskError) throw taskError;

      // Deduct credits from giver and place in escrow (credits_held)
      if (giverId) {
        const { data: giverProfile } = await supabase
          .from('profiles')
          .select('credits, credits_held')
          .eq('id', giverId)
          .single();

        if (giverProfile) {
          await supabase
            .from('profiles')
            .update({
              credits: Math.max(0, (giverProfile.credits || 0) - task.budget),
              credits_held: (giverProfile.credits_held || 0) + task.budget,
            })
            .eq('id', giverId);
        }
      }

      // Create conversation for chat
      const { error: conversationError } = await supabase
        .from('conversations')
        .upsert({
          task_id: task.id,
          creator_id: giverId,
          helper_id: application.applicant_id,
        }, {
          onConflict: 'task_id',
          ignoreDuplicates: true
        });

      if (conversationError) {
        console.error('Error creating conversation:', conversationError);
      }

      // Refresh applications list
      await fetchApplications();
      
      // Call refresh callback if provided
      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Error approving application:', error);
      alert('Failed to approve application');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (application: Application) => {
    if (!task) return;

    setProcessingId(application.id);
    try {
      // Return credits to giver (release from their escrow)
      const currentUser = await supabase.auth.getUser();
      const giverId = currentUser.data.user?.id;

      if (giverId) {
        const { data: giverData } = await supabase
          .from('profiles')
          .select('credits, credits_held')
          .eq('id', giverId)
          .single();

        if (giverData && (giverData.credits_held || 0) >= task.budget) {
          await supabase
            .from('profiles')
            .update({
              credits: (giverData.credits || 0) + task.budget,
              credits_held: (giverData.credits_held || 0) - task.budget,
            })
            .eq('id', giverId);
        }
      }

      // Check if this is from old system or new system
      const isOldSystem = application.source === 'old_system' || application.id.startsWith('old-');

      if (!isOldSystem) {
        // Update application status in new system
        const { error: appError } = await supabase
          .from('task_applications')
          .update({
            status: 'rejected',
            responded_at: new Date().toISOString(),
          })
          .eq('id', application.id);

        if (appError) throw appError;
      } else {
        console.log('Rejecting old system application, migrating to new system');
        // Migrate to new system with rejected status
        const { error: insertError } = await supabase
          .from('task_applications')
          .insert({
            task_id: task.id,
            applicant_id: application.applicant_id,
            status: 'rejected',
            applied_at: application.applied_at,
            responded_at: new Date().toISOString(),
          });
        
        if (insertError && insertError.code !== '23505') { // Ignore duplicate errors
          throw insertError;
        }
      }

      // Refresh applications list
      await fetchApplications();
      
      // Call refresh callback if provided
      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Error rejecting application:', error);
      alert('Failed to reject application');
    } finally {
      setProcessingId(null);
    }
  };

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
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'approved':
        return { backgroundColor: '#E8F5E9', color: '#4CAF50' };
      case 'rejected':
        return { backgroundColor: '#FFEBEE', color: '#F44336' };
      default:
        return { backgroundColor: '#FFF3E0', color: '#FF9800' };
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'approved':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      default:
        return 'Pending';
    }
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

  if (!task) return null;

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
          <Text style={styles.headerTitle}>Applications</Text>
          <View style={{ width: 28 }} />
        </View>

        {/* Task Info */}
        <View style={styles.taskInfo}>
          <Text style={styles.taskTitle}>{task.title}</Text>
          <View style={styles.taskMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="gift" size={16} color="#4CAF50" />
              <Text style={styles.metaText}>{task.budget} subs</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={16} color="#666" />
              <Text style={styles.metaText}>{task.location}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="people-outline" size={16} color="#666" />
              <Text style={styles.metaText}>{applications.length} application{applications.length !== 1 ? 's' : ''}</Text>
            </View>
          </View>
        </View>

        {/* Applications List */}
        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={styles.scrollViewContent}
          showsVerticalScrollIndicator={true}
        >
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#000" />
              <Text style={styles.loadingText}>Loading applications...</Text>
            </View>
          ) : applications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color="#CCC" />
              <Text style={styles.emptyText}>No applications yet</Text>
              <Text style={styles.emptySubtext}>
                When someone applies for your task, they'll appear here
              </Text>
            </View>
          ) : (
            <View style={styles.applicationsList}>
              {applications.map((application, index) => {
                console.log(`Rendering application ${index + 1}:`, application.applicant_name, application.status);
                return (
                <View key={application.id} style={styles.applicationCard}>
                  {/* Applicant Info */}
                  <View style={styles.applicantHeader}>
                    <View style={styles.applicantLeft}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {getInitials(application.applicant_name)}
                        </Text>
                      </View>
                      <View style={styles.applicantInfo}>
                        <Text style={styles.applicantName}>
                          {application.applicant_name}
                        </Text>
                        <View style={styles.verifiedBadge}>
                          <Ionicons name="checkmark-circle" size={14} color="#4CAF50" />
                          <Text style={styles.verifiedText}>Verified Student</Text>
                        </View>
                        {application.average_rating !== null && application.average_rating !== undefined && application.average_rating > 0 && (
                          <View style={styles.ratingContainer}>
                            <Text style={styles.ratingText}>Rated {application.average_rating.toFixed(1)}</Text>
                            <View style={styles.starsContainer}>
                              {renderStars(application.average_rating)}
                            </View>
                          </View>
                        )}
                        <Text style={styles.appliedDate}>
                          Applied {formatDate(application.applied_at)}
                        </Text>
                      </View>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: getStatusBadgeStyle(application.status).backgroundColor },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          { color: getStatusBadgeStyle(application.status).color },
                        ]}
                      >
                        {getStatusText(application.status)}
                      </Text>
                    </View>
                  </View>

                  {/* Action Buttons - Only show for pending applications */}
                  {application.status === 'pending' && (
                    <View style={styles.actionButtons}>
                      <Pressable
                        style={[styles.actionButton, styles.rejectButton]}
                        onPress={() => handleReject(application)}
                        disabled={processingId === application.id}
                      >
                        {processingId === application.id ? (
                          <ActivityIndicator size="small" color="#000" />
                        ) : (
                          <>
                            <Ionicons name="close-circle-outline" size={20} color="#000" />
                            <Text style={styles.rejectButtonText}>Reject</Text>
                          </>
                        )}
                      </Pressable>
                      <Pressable
                        style={[styles.actionButton, styles.approveButton]}
                        onPress={() => handleApprove(application)}
                        disabled={processingId === application.id}
                      >
                        {processingId === application.id ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <>
                            <Ionicons name="checkmark-circle" size={20} color="#fff" />
                            <Text style={styles.approveButtonText}>Approve</Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                  )}
                </View>
                );
              })}
            </View>
          )}
        </ScrollView>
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
  },
  taskInfo: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  taskTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 8,
  },
  taskMeta: {
    flexDirection: 'row',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 14,
    color: '#666',
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  emptySubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  applicationsList: {
    padding: 16,
    gap: 12,
  },
  applicationCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  applicantHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  applicantLeft: {
    flexDirection: 'row',
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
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
    fontSize: 16,
    fontWeight: '700',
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
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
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
  appliedDate: {
    fontSize: 12,
    color: '#999',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  rejectButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  rejectButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  approveButton: {
    backgroundColor: '#000',
  },
  approveButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
});
