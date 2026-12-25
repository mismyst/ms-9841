import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { supabase } from '../../lib/supabase';
import AcceptedTaskModal from '../AcceptedTaskModal';
import ApplicationsListModal from '../ApplicationsListModal';
import ApprovalModal from '../ApprovalModal';
import EditTaskModal from '../EditTaskModal';
import NotificationsModal from '../NotificationsModal';
import PaymentSuccessModal from '../PaymentSuccessModal';
import ProofReviewModal from '../ProofReviewModal';
import RatingModal from '../RatingModal';
import SuburnIcon from '../SuburnIcon';
import TaskCompletionModal from '../TaskCompletionModal';
import TaskDetailsModal from '../TaskDetailsModal';

const { width } = Dimensions.get('window');

// Placeholder images
const TASK_IMAGES = [
  require('../../assets/images/card1.png'),
  require('../../assets/images/card2.png'),
  require('../../assets/images/card3.png'),
  require('../../assets/images/card4.png'),
];

interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  budget: number;
  location: string;
  status: string;
  created_at: string;
  creator_name: string;
  user_id: string;
  applicant_id?: string | null;
  application_status?: string | null;
  application_id?: string | null;
  proof_url?: string;
  proof_status?: string | null;
  proof_description?: string;
  rejection_reason?: string;
  proof_submitted_at?: string;
  pending_applications_count?: number;
  approved_applications_count?: number;
  user_has_applied?: boolean;
  user_application_status?: string | null;
}

type FilterTab = 'All' | 'Posted' | 'Completed';

interface TasksScreenProps {
  onNavigateToChat?: (taskId: string) => void;
}

export default function TasksScreen({ onNavigateToChat }: TasksScreenProps = {}) {
  const { darkMode } = useTheme();
  const styles = getStyles(darkMode);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('All');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [userCredits, setUserCredits] = useState(500);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState({ title: '', subtitle: '' });
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showAcceptedModal, setShowAcceptedModal] = useState(false);
  const [showProofReviewModal, setShowProofReviewModal] = useState(false);
  const [showApplicationsModal, setShowApplicationsModal] = useState(false);
  const [showEditTaskModal, setShowEditTaskModal] = useState(false);
  const [showTaskCompletionModal, setShowTaskCompletionModal] = useState(false);
  const [showPaymentSuccessModal, setShowPaymentSuccessModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [helperName, setHelperName] = useState('Helper');
  const [helperRating, setHelperRating] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const channelRef = useRef<any>(null);

  useEffect(() => {
    getCurrentUser();
  }, []);

  // Real-time subscription: auto-refresh when tasks or applications change
  useEffect(() => {
    if (!currentUserId) return;

    channelRef.current = supabase
      .channel('tasks-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => {
        fetchOtherUsersTasks();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'task_applications' }, () => {
        fetchOtherUsersTasks();
      })
      .subscribe();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [currentUserId, activeFilter]);

  useEffect(() => {
    if (currentUserId) {
      fetchOtherUsersTasks();
      fetchUnreadNotifications();
      fetchUserCredits();
    }
  }, [currentUserId, activeFilter]);

  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [showToast]);

  const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.id) {
      setCurrentUserId(user.id);
      
      // Fetch user credits
      const { data: profileData } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', user.id)
        .single();
      
      if (profileData?.credits !== undefined) {
        setUserCredits(profileData.credits);
      }

      // Fetch unread notifications
      fetchUnreadNotifications();
    }
  };

  const fetchUserCredits = async () => {
    if (!currentUserId) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', currentUserId)
        .single();

      if (error) throw error;
      if (data?.credits !== undefined) {
        setUserCredits(data.credits);
      }
    } catch (error) {
      console.error('Error fetching credits:', error);
    }
  };

  const fetchUnreadNotifications = async () => {
    if (!currentUserId) return;

    try {
      const { data, error } = await supabase
        .from('task_notifications')
        .select('id', { count: 'exact' })
        .eq('user_id', currentUserId)
        .eq('is_read', false);

      if (error) throw error;
      setUnreadCount(data?.length || 0);
    } catch (error) {
      console.error('Error fetching unread notifications:', error);
    }
  };

  const fetchOtherUsersTasks = async () => {
    if (!currentUserId) return;
    
    setLoading(true);
    try {
      // First, get task IDs where user has applied (from task_applications table)
      const { data: appliedTasksData } = await supabase
        .from('task_applications')
        .select('task_id, status')
        .eq('applicant_id', currentUserId);

      const appliedTaskIds = appliedTasksData?.map(app => app.task_id) || [];
      // Map task_id → this user's application status
      const userApplicationStatuses: Record<string, string> = {};
      appliedTasksData?.forEach((app: any) => {
        userApplicationStatuses[app.task_id] = app.status;
      });

      let query = supabase
        .from('tasks')
        .select(`
          *,
          profiles:user_id (
            first_name,
            last_name
          )
        `)
        .order('created_at', { ascending: false });

      // Apply filter based on tab
      if (activeFilter === 'All') {
        // Show:
        // 1. Open tasks from other users that current user can apply to
        // 2. Tasks current user applied to (from task_applications)
        // 3. Tasks current user applied to (old system - applicant_id)
        // 4. Current user's posted tasks (all statuses)
        
        if (appliedTaskIds.length > 0) {
          query = query.or(`and(status.eq.open,user_id.neq.${currentUserId}),id.in.(${appliedTaskIds.join(',')}),applicant_id.eq.${currentUserId},user_id.eq.${currentUserId}`);
        } else {
          query = query.or(`and(status.eq.open,user_id.neq.${currentUserId}),applicant_id.eq.${currentUserId},user_id.eq.${currentUserId}`);
        }
      } else if (activeFilter === 'Posted') {
        // Show only current user's posted tasks
        query = query.eq('user_id', currentUserId);
      } else if (activeFilter === 'Completed') {
        // Show completed tasks where user is involved (creator or applicant)
        query = query
          .in('status', ['completed', 'payment_completed'])
          .or(`user_id.eq.${currentUserId},applicant_id.eq.${currentUserId}`);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Fetch application counts for each task
      const taskIds = data?.map((task: any) => task.id) || [];
      let applicationCounts: Record<string, { pending: number; approved: number }> = {};
      
      if (taskIds.length > 0) {
        const { data: appData } = await supabase
          .from('task_applications')
          .select('task_id, status')
          .in('task_id', taskIds);
        
        if (appData) {
          applicationCounts = appData.reduce((acc: any, app: any) => {
            if (!acc[app.task_id]) {
              acc[app.task_id] = { pending: 0, approved: 0 };
            }
            if (app.status === 'pending') {
              acc[app.task_id].pending++;
            } else if (app.status === 'approved') {
              acc[app.task_id].approved++;
            }
            return acc;
          }, {});
        }
      }

      const formattedTasks = data?.map((task: any) => {
        // Determine if user has applied using ONLY the task_applications table (source of truth)
        const hasAppliedViaNewSystem = appliedTaskIds.includes(task.id);
        // For the old system, only consider applicant_id if this user is NOT the creator
        const hasAppliedViaOldSystem = task.applicant_id === currentUserId && task.user_id !== currentUserId;
        const userHasApplied = hasAppliedViaNewSystem || hasAppliedViaOldSystem;
        
        const isCreator = task.user_id === currentUserId;

        return {
          id: task.id,
          title: task.title,
          description: task.description,
          category: task.category,
          budget: task.budget,
          location: task.location,
          status: task.status,
          created_at: task.created_at,
          creator_name: task.profiles ? `${task.profiles.first_name} ${task.profiles.last_name}` : 'Unknown',
          user_id: task.user_id,
          // Only use applicant_id/application_status for post-approval flow (proof, accepted status)
          // These are set by ApplicationsListModal when creator approves an applicant
          applicant_id: task.applicant_id,
          application_status: task.application_status,
          application_id: task.application_id,
          proof_url: task.proof_url,
          proof_status: task.proof_status,
          proof_description: task.proof_description,
          rejection_reason: task.rejection_reason,
          proof_submitted_at: task.proof_submitted_at,
          pending_applications_count: applicationCounts[task.id]?.pending || 0,
          approved_applications_count: applicationCounts[task.id]?.approved || 0,
          user_has_applied: userHasApplied,
          user_application_status: userApplicationStatuses[task.id] || null,
        };
      }) || [];

      // Debug logging
      console.log('=== Tasks Debug ===');
      console.log('Current User ID:', currentUserId);
      formattedTasks.forEach((t, index) => {
        console.log(`Task ${index + 1}: "${t.title}"`, {
          task_id: t.id,
          creator_id: t.user_id,
          is_creator: t.user_id === currentUserId,
          applicant_id: t.applicant_id,
          application_status: t.application_status,
          user_has_applied: t.user_has_applied,
          pending_apps: t.pending_applications_count,
        });
      });
      console.log('==========================================');
      formattedTasks.forEach((t, index) => {
        if (t.proof_url || t.proof_status) {
          console.log(`Task ${index + 1}:`, {
            title: t.title,
            proof_url_preview: t.proof_url ? t.proof_url.substring(0, 50) + '...' : null,
            proof_status: t.proof_status,
            hasProofUrl: !!t.proof_url,
            application_status: t.application_status,
          });
        }
      });
      console.log('============================');

      setTasks(formattedTasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTaskImage = (index: number) => {
    return TASK_IMAGES[index % TASK_IMAGES.length];
  };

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
      return `${diffInMinutes}m`;
    } else if (diffInMinutes < 1440) {
      return `${Math.floor(diffInMinutes / 60)}h`;
    } else {
      return `${Math.floor(diffInMinutes / 1440)}d`;
    }
  };

  const showTaskNotification = (title: string, subtitle: string) => {
    setToastMessage({ title, subtitle });
    setShowToast(true);
  };

  const handleTaskPress = (task: Task) => {
    console.log('Task pressed:', {
      title: task.title,
      task_user_id: task.user_id,
      current_user_id: currentUserId,
      applicant_id: task.applicant_id,
      application_status: task.application_status,
      application_id: task.application_id,
      task_status: task.status,
      isOwnTask: task.user_id === currentUserId
    });

    setSelectedTask(task);
    
    // Determine which modal to show based on task state
    // COMPLETED TASKS - show read-only view
    if (task.status === 'completed' || task.status === 'payment_completed') {
      console.log('Opening TaskDetailsModal - completed task (read-only)');
      setShowTaskModal(true);
      return;
    }
    // FOR YOUR OWN TASKS (You are the creator)
    if (task.user_id === currentUserId && (task.pending_applications_count || 0) > 0) {
      // Your task with pending applications - show applications list modal
      console.log('Opening ApplicationsListModal - your task with pending applications');
      setShowApplicationsModal(true);
    } else if (task.user_id === currentUserId && task.applicant_id && task.application_status === 'applied') {
      // Your task with pending application (old system) - show approval modal
      console.log('Opening ApprovalModal - your task with pending application');
      setShowApprovalModal(true);
    } else if (task.user_id === currentUserId && task.application_status === 'accepted' && task.status === 'in_progress' && task.proof_status === 'pending_review') {
      // Your task with proof submitted - show proof review modal
      console.log('Opening ProofReviewModal - proof submitted for review');
      fetchHelperName(task.applicant_id);
      setShowProofReviewModal(true);
    } else if (task.user_id === currentUserId && task.application_status === 'accepted' && task.status === 'in_progress') {
      // Your task that was approved - show accepted modal
      console.log('Opening AcceptedModal - your task that was approved');
      fetchHelperName(task.applicant_id);
      setShowAcceptedModal(true);
    } else if (task.user_id === currentUserId && !task.application_status) {
      // Your open task with no applications - show read-only task details
      console.log('Opening TaskDetailsModal - your task (owner view)');
      setShowTaskModal(true);
    }
    // FOR TASKS YOU APPLIED TO (You are the applicant)
    else if (task.applicant_id === currentUserId && task.application_status === 'accepted' && task.status === 'in_progress') {
      // Task you applied to and was accepted - show accepted modal
      console.log('Opening AcceptedModal - task you applied to was accepted');
      setShowAcceptedModal(true);
    } else if (task.applicant_id === currentUserId && task.application_status === 'applied') {
      // Task you applied to and is still pending - show details (read-only)
      console.log('Opening TaskDetailsModal - task you applied to (read-only)');
      setShowTaskModal(true);
    }
    // FOR OTHER USERS' TASKS (You can apply)
    else if (task.user_id !== currentUserId && task.status === 'open' && !task.user_has_applied) {
      // Open task from another user - show apply modal
      console.log('Opening TaskDetailsModal - other user task you can apply to');
      setShowTaskModal(true);
    } else if (task.user_id !== currentUserId && task.status === 'open' && task.user_has_applied) {
      // Task you already applied to - show details only
      console.log('Opening TaskDetailsModal - task you already applied to (read-only)');
      setShowTaskModal(true);
    } else {
      console.log('No modal condition matched');
    }
  };

  const handleApplyToTask = async () => {
    if (!selectedTask || !currentUserId) {
      console.log('Apply blocked: Missing data', { selectedTask, currentUserId });
      return;
    }

    console.log('Starting application process:', {
      taskId: selectedTask.id,
      taskTitle: selectedTask.title,
      applicantId: currentUserId,
    });

    setIsApplying(true);
    try {
      console.log('Creating application in task_applications table...');

      // Create application in task_applications table
      const { data: applicationData, error: applicationError } = await supabase
        .from('task_applications')
        .insert({
          task_id: selectedTask.id,
          applicant_id: currentUserId,
          status: 'pending',
        })
        .select()
        .single();

      console.log('Application creation result:', { applicationData, applicationError });

      if (applicationError) {
        // Check if it's a duplicate application error
        if (applicationError.code === '23505') {
          showTaskNotification('Already Applied', 'You have already applied to this task');
          return;
        }
        throw applicationError;
      }

      // NOTE: For the new multi-application system, we do NOT update applicant_id/application_status 
      // in the tasks table, as those fields are for the old single-applicant system only.
      // All application tracking is done via the task_applications table.

      // No credit deduction on apply — credits are deducted from the GIVER when they approve a helper.

      // Create a notification for the task creator
      console.log('Creating notification for task creator...');
      const { error: notificationError } = await supabase
        .from('task_notifications')
        .insert({
          user_id: selectedTask.user_id,
          task_id: selectedTask.id,
          notification_type: 'task_applied',
          message: `Someone applied to your task: ${selectedTask.title}`,
        });

      if (notificationError) {
        console.error('Error creating notification:', notificationError);
        // Don't throw - application was successful even if notification fails
      }

      console.log('Application successful! Updating UI...');

      // Show success notification
      showTaskNotification('Application Submitted!', `You applied for '${selectedTask.title}'`);

      // Refresh tasks list
      fetchOtherUsersTasks();
      
      // Close modal after short delay
      setTimeout(() => {
        setShowTaskModal(false);
      }, 1500);
    } catch (error) {
      console.error('Error applying to task:', error);
      showTaskNotification('Error', 'Failed to apply to task');
    } finally {
      setIsApplying(false);
    }
  };

  const handleApproveTask = async () => {
    if (!selectedTask || !currentUserId) return;

    setIsProcessing(true);
    try {
      // Update task to accepted status
      const { error: updateError } = await supabase
        .from('tasks')
        .update({
          application_status: 'accepted',
          status: 'in_progress',
        })
        .eq('id', selectedTask.id);

      if (updateError) throw updateError;

      // Deduct credits from giver (task creator) and place in escrow (credits_held)
      const { data: giverProfile, error: giverProfileError } = await supabase
        .from('profiles')
        .select('credits, credits_held')
        .eq('id', currentUserId)
        .single();

      if (giverProfileError) throw giverProfileError;

      if ((giverProfile.credits || 0) < selectedTask.budget) {
        showTaskNotification('Insufficient Credits', `You need ${selectedTask.budget} reward points to approve this task`);
        // Rollback task status
        await supabase.from('tasks').update({ application_status: null, status: 'open' }).eq('id', selectedTask.id);
        return;
      }

      const { error: escrowError } = await supabase
        .from('profiles')
        .update({
          credits: (giverProfile.credits || 0) - selectedTask.budget,
          credits_held: (giverProfile.credits_held || 0) + selectedTask.budget,
        })
        .eq('id', currentUserId);

      if (escrowError) throw escrowError;

      // Create conversation for chat (if it doesn't exist)
      if (selectedTask.applicant_id) {
        const { error: conversationError } = await supabase
          .from('conversations')
          .upsert({
            task_id: selectedTask.id,
            creator_id: currentUserId,
            helper_id: selectedTask.applicant_id,
          }, {
            onConflict: 'task_id',
            ignoreDuplicates: true
          });

        if (conversationError) {
          console.error('Error creating conversation:', conversationError);
          // Don't throw - conversation creation failure shouldn't block approval
        } else {
          console.log('Conversation created for task:', selectedTask.id);
        }
      }

      // Create notification for the applicant
      if (selectedTask.applicant_id) {
        const { error: notificationError } = await supabase
          .from('task_notifications')
          .insert({
            user_id: selectedTask.applicant_id,
            task_id: selectedTask.id,
            notification_type: 'task_accepted',
            message: `Your application for '${selectedTask.title}' has been approved!`,
          });

        if (notificationError) {
          console.error('Error creating notification:', notificationError);
        }
      }

      // Show success notification (credits will be earned after proof approval)
      showTaskNotification('Application Approved!', 'Helper can now start working on the task');

      // Close modal
      setShowApprovalModal(false);

      // Refresh tasks
      fetchOtherUsersTasks();
      fetchUserCredits();
    } catch (error) {
      console.error('Error approving task:', error);
      showTaskNotification('Error', 'Failed to approve application');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRejectTask = async () => {
    if (!selectedTask || !currentUserId) return;

    setIsProcessing(true);
    try {
      // Return credits to giver (release from their escrow — no helper escrow exists)
      const { data: giverData } = await supabase
        .from('profiles')
        .select('credits, credits_held')
        .eq('id', currentUserId)
        .single();

      if (giverData && (giverData.credits_held || 0) >= selectedTask.budget) {
        await supabase
          .from('profiles')
          .update({
            credits: (giverData.credits || 0) + selectedTask.budget,
            credits_held: (giverData.credits_held || 0) - selectedTask.budget,
          })
          .eq('id', currentUserId);
      }

      // Reset task application status and application_id
      const { error: updateError } = await supabase
        .from('tasks')
        .update({
          applicant_id: null,
          application_status: null,
          application_id: null,
          applied_at: null,
        })
        .eq('id', selectedTask.id);

      if (updateError) throw updateError;

      // Create notification for the applicant
      if (selectedTask.applicant_id) {
        const { error: notificationError } = await supabase
          .from('task_notifications')
          .insert({
            user_id: selectedTask.applicant_id,
            task_id: selectedTask.id,
            notification_type: 'task_rejected',
            message: `Your application for '${selectedTask.title}' was not accepted. Credits have been refunded.`,
          });

        if (notificationError) {
          console.error('Error creating notification:', notificationError);
        }
      }

      // Show notification
      showTaskNotification('Application Rejected', 'Your reward points have been refunded');

      // Close modal
      setShowApprovalModal(false);

      // Refresh tasks
      fetchOtherUsersTasks();
    } catch (error) {
      console.error('Error rejecting task:', error);
      showTaskNotification('Error', 'Failed to reject application');
    } finally {
      setIsProcessing(false);
    }
  };

  const fetchHelperName = async (helperId?: string | null) => {
    if (!helperId) return;
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('first_name, last_name, average_rating')
        .eq('id', helperId)
        .single();

      if (error) throw error;
      if (data) {
        setHelperName(`${data.first_name} ${data.last_name}`);
        setHelperRating(data.average_rating ?? 0);
      }
    } catch (error) {
      console.error('Error fetching helper name:', error);
    }
  };

  const handleProofApprove = async () => {
    // Send notifications now that RPC has succeeded
    if (selectedTask) {
      // Notify helper
      if (selectedTask.applicant_id) {
        await supabase.from('task_notifications').insert({
          user_id: selectedTask.applicant_id,
          task_id: selectedTask.id,
          notification_type: 'task_completed',
          message: `Your proof was approved! You earned ${selectedTask.budget} reward points for: ${selectedTask.title}`,
        });
      }
      // Notify giver
      await supabase.from('task_notifications').insert({
        user_id: selectedTask.user_id,
        task_id: selectedTask.id,
        notification_type: 'task_completed',
        message: `Task completed! ${selectedTask.budget} reward points paid for: ${selectedTask.title}`,
      });
    }
    // Close proof review modal and show task completion modal
    setShowProofReviewModal(false);
    setShowTaskCompletionModal(true);
  };

  const handlePaymentComplete = (helperNameFromModal: string) => {
    // Close task completion modal and show payment success modal
    setHelperName(helperNameFromModal);
    setShowTaskCompletionModal(false);
    setShowPaymentSuccessModal(true);
    // Refresh tasks and credits
    fetchOtherUsersTasks();
    fetchUserCredits();
  };

  const handleRateHelper = () => {
    // Close payment success modal and show rating modal
    setShowPaymentSuccessModal(false);
    setShowRatingModal(true);
  };

  const handleBackHome = () => {
    // Close payment success modal and refresh
    setShowPaymentSuccessModal(false);
    setSelectedTask(null);
    fetchOtherUsersTasks();
  };

  const handleRatingSubmit = () => {
    // Close rating modal and refresh
    setShowRatingModal(false);
    setSelectedTask(null);
    fetchOtherUsersTasks();
    showTaskNotification('Rating Submitted', 'Thank you for your feedback!');
  };

  const handleRatingClose = () => {
    // User skipped rating
    setShowRatingModal(false);
    setSelectedTask(null);
    fetchOtherUsersTasks();
  };

  const handleProofReject = () => {
    // Refresh tasks after proof rejection
    fetchOtherUsersTasks();
    showTaskNotification('Changes Requested', 'The helper has been notified');
  };

  const handleEditTask = (task: Task) => {
    // Only allow editing open tasks with no accepted applicant
    if (task.status !== 'open' || task.application_status === 'accepted') return;
    setSelectedTask(task);
    setShowEditTaskModal(true);
  };

  const handleViewDetails = (task: Task) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const handleMarkComplete = async (taskId: string) => {
    try {
      console.log('Marking task as complete:', taskId);

      // Update task status to completed
      const { error } = await supabase
        .from('tasks')
        .update({ status: 'completed' })
        .eq('id', taskId);

      if (error) throw error;

      // Show success notification
      showTaskNotification('Task Completed!', 'Chat history has been deleted');

      // Refresh tasks list
      fetchOtherUsersTasks();
    } catch (error) {
      console.error('Error marking task complete:', error);
      showTaskNotification('Error', 'Failed to mark task as complete');
      throw error;
    }
  };

  return (
    <SafeAreaProvider style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <StatusBar
          barStyle={darkMode ? 'light-content' : 'dark-content'}
          backgroundColor={darkMode ? '#000' : '#ffffff'}
          translucent={false}
        />
      
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tasks</Text>
        <View style={styles.headerRight}>
          {/* Credits Display */}
          <View style={styles.creditsContainer}>
             <SuburnIcon size={20} />
            <Text style={styles.creditsText}>{userCredits}</Text>
          </View>
          <Pressable
            onPress={() => {
              setShowNotifications(true);
              fetchUnreadNotifications();
            }}
            style={styles.notificationButton}
          >
            <Ionicons
              name="notifications"
              size={20}
              color="#000"
              style={{
                backgroundColor: '#D7F266',
                padding: 10,
                borderRadius: 50,
                textAlign: 'center',
            
                // Android shadow
                elevation: 4,
            
                // iOS shadow
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
              }}
            />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* FILTER TABS */}
      <View style={styles.filterContainer}>
        <View style={styles.segmentedControl}>
          {(['All', 'Posted', 'Completed'] as FilterTab[]).map((filter, index) => (
            <Pressable
              key={filter}
              style={[
                styles.filterTab,
                index === 0 && styles.filterTabFirst,
                index === 2 && styles.filterTabLast,
                activeFilter === filter && styles.filterTabActive,
              ]}
              onPress={() => setActiveFilter(filter)}
            >
              <Text
                style={[
                  styles.filterTabText,
                  activeFilter === filter && styles.filterTabTextActive,
                ]}
              >
                {filter}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* TASKS GRID */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await Promise.all([fetchOtherUsersTasks(), fetchUserCredits()]);
              setRefreshing(false);
            }}
            tintColor={darkMode ? '#fff' : '#000'}
            colors={['#000']}
          />
        }
      >
        {showToast && (
          <View style={styles.toastContainer}>
            <View style={styles.toastContent}>
              <View style={styles.toastTextContainer}>
                <Text style={styles.toastTitle}>{toastMessage.title}</Text>
                <Text style={styles.toastSubtitle}>{toastMessage.subtitle}</Text>
              </View>
              <Pressable style={styles.toastButton} onPress={() => setShowToast(false)}>
                <Ionicons name="close" size={20} color="#000" />
              </Pressable>
            </View>
          </View>
        )}
        
        <View style={styles.taskGrid}>
          {loading ? (
            <ActivityIndicator size="large" color="#000" style={styles.loader} />
          ) : tasks.length === 0 ? (
            <Text style={styles.emptyText}>No tasks available</Text>
          ) : (
            tasks.map((task, index) => (
              <View 
                key={task.id} 
                style={styles.taskCard}
              >
                {/* Header with avatar/name and subs amount */}
                <View style={styles.taskHeader}>
                  <View style={styles.taskHeaderLeft}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{getInitials(task.creator_name)}</Text>
                    </View>
                    <View style={styles.taskMeta}>
                      <Text style={styles.creatorName} numberOfLines={1}>{task.creator_name}</Text>
                      <View style={styles.metaRow}>
                        <Text style={styles.metaText}>{task.location}</Text>
                        <Text style={styles.metaDot}>•</Text>
                        <Text style={styles.metaText}>{getTimeAgo(task.created_at)}</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.subsContainer}>
                    <SuburnIcon size={20} />
                    <Text style={[
                      styles.subsAmount,
                      (task.status === 'completed' || task.status === 'payment_completed')
                        ? task.applicant_id === currentUserId && task.user_id !== currentUserId
                          ? styles.positiveAmount
                          : styles.negativeAmount
                        : null,
                    ]}>
                      {(task.status === 'completed' || task.status === 'payment_completed')
                        ? task.applicant_id === currentUserId && task.user_id !== currentUserId
                          ? `+${task.budget}`   // helper: earned
                          : task.user_id === currentUserId
                            ? `-${task.budget}` // creator: spent
                            : task.budget
                        : task.budget}
                    </Text>
                  </View>
                </View>
                
                <View style={styles.taskContent}>
                  {/* Badge Logic - Mutually Exclusive */}
                  {(() => {
                    const isCreator = task.user_id === currentUserId;
                    const isApprovedApplicant = task.applicant_id === currentUserId && task.application_status === 'accepted';
                    
                    // COMPLETED: Tasks with completed or payment_completed status
                    if (task.status === 'completed' || task.status === 'payment_completed') {
                      return (
                        <View style={[styles.newBadge, styles.completedBadge]}>
                          <Text style={[styles.newBadgeText, styles.completedBadgeText]}>COMPLETED</Text>
                        </View>
                      );
                    }

                    // ===== CREATOR VIEW (you posted this task) =====
                    if (isCreator) {
                      // Your task with proof submitted for review
                      if (task.application_status === 'accepted' && task.status === 'in_progress') {
                        if (task.proof_status === 'pending_review') {
                          return (
                            <View style={[styles.newBadge, styles.reviewProofBadge]}>
                              <Text style={[styles.newBadgeText, styles.reviewProofBadgeText]}>REVIEW PROOF</Text>
                            </View>
                          );
                        } else if (task.proof_status === 'revision_required') {
                          return (
                            <View style={[styles.newBadge, styles.rejectedBadge]}>
                              <Text style={[styles.newBadgeText, styles.rejectedBadgeText]}>CHANGES REQUESTED</Text>
                            </View>
                          );
                        } else {
                          return (
                            <View style={[styles.newBadge, styles.awaitingBadge]}>
                              <Text style={[styles.newBadgeText, styles.awaitingBadgeText]}>AWAITING PROOF</Text>
                            </View>
                          );
                        }
                      }
                      // Your task with pending applications (new multi-application system)
                      if ((task.pending_applications_count || 0) > 0) {
                        return (
                          <View style={[styles.newBadge, styles.appliedBadge]}>
                            <Text style={[styles.newBadgeText, styles.appliedBadgeText]}>
                              {task.pending_applications_count} APPLICATION{(task.pending_applications_count || 0) > 1 ? 'S' : ''}
                            </Text>
                          </View>
                        );
                      }
                      // Your task with old system application (no new system apps)
                      if (task.application_status === 'applied' && (task.pending_applications_count || 0) === 0) {
                        return (
                          <View style={[styles.newBadge, styles.appliedBadge]}>
                            <Text style={[styles.newBadgeText, styles.appliedBadgeText]}>APPLIED</Text>
                          </View>
                        );
                      }
                      // Your open task with no applications
                      return (
                        <View style={styles.newBadge}>
                          <Text style={styles.newBadgeText}>{activeFilter === 'Posted' ? 'OPEN' : 'YOUR TASK'}</Text>
                        </View>
                      );
                    }

                    // ===== APPLICANT VIEW (you applied or were accepted) =====
                    // You were accepted for this task
                    if (isApprovedApplicant && task.status === 'in_progress') {
                      return (
                        <View style={[styles.newBadge, styles.acceptedBadge]}>
                          <Text style={[styles.newBadgeText, styles.acceptedBadgeText]}>ACCEPTED</Text>
                        </View>
                      );
                    }
                    // Your application was rejected
                    if (task.user_application_status === 'rejected') {
                      return (
                        <View style={[styles.newBadge, styles.notSelectedBadge]}>
                          <Text style={[styles.newBadgeText, styles.notSelectedBadgeText]}>NOT SELECTED</Text>
                        </View>
                      );
                    }
                    // You applied to this task (pending)
                    if (task.user_has_applied && task.status === 'open') {
                      return (
                        <View style={[styles.newBadge, styles.appliedBadge]}>
                          <Text style={[styles.newBadgeText, styles.appliedBadgeText]}>APPLIED</Text>
                        </View>
                      );
                    }

                    // ===== OTHER USERS' TASKS (you can apply) =====
                    if (task.status === 'open') {
                      return (
                        <View style={styles.newBadge}>
                          <Text style={styles.newBadgeText}>NEW TASK</Text>
                        </View>
                      );
                    }
                    return null;
                  })()}
                  <Text style={styles.taskTitle} numberOfLines={2}>
                    {task.title}
                  </Text>
                  
                  {/* Action Buttons */}
                  <View style={styles.actionButtons}>
                    {(() => {
                      const isCreator = task.user_id === currentUserId;
                      const isApprovedApplicant = task.applicant_id === currentUserId && task.application_status === 'accepted';

                      // For completed tasks - show View Details only
                      if (task.status === 'completed' || task.status === 'payment_completed') {
                        return (
                          <>
                            <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleTaskPress(task)}>
                              <Text style={styles.secondaryButtonText}>View Details</Text>
                              <Ionicons name="arrow-forward" size={16} color="#000" />
                            </Pressable>
                          </>
                        );
                      }

                      // ===== CREATOR VIEW (you posted this task) =====
                      if (isCreator) {
                        // Accepted task with proof submitted - show Review Proof or View Details
                        if (task.application_status === 'accepted' && task.status === 'in_progress') {
                          const showReviewButton = task.proof_status === 'pending_review';
                          return (
                            <>
                              <Pressable 
                                style={[styles.actionButton, styles.primaryButton]}
                                onPress={() => handleTaskPress(task)}
                              >
                                <Text style={styles.primaryButtonText}>
                                  {showReviewButton ? 'Review Proof' : 'View Details'}
                                </Text>
                              </Pressable>
                              <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleTaskPress(task)}>
                                <Text style={styles.secondaryButtonText}>Chat</Text>
                                <Ionicons name="chatbubble-outline" size={16} color="#000" />
                              </Pressable>
                            </>
                          );
                        }
                        // Your task with pending applications (new multi-application system)
                        if ((task.pending_applications_count || 0) > 0) {
                          return (
                            <>
                              <Pressable style={[styles.actionButton, styles.primaryButton]} onPress={() => handleTaskPress(task)}>
                                <Text style={styles.primaryButtonText}>
                                  Review ({task.pending_applications_count})
                                </Text>
                              </Pressable>
                              <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleViewDetails(task)}>
                                <Text style={styles.secondaryButtonText}>View Details</Text>
                                <Ionicons name="arrow-forward" size={16} color="#000" />
                              </Pressable>
                            </>
                          );
                        }
                        // Your task with old system application (no new system apps)
                        if (task.application_status === 'applied' && (task.pending_applications_count || 0) === 0) {
                          return (
                            <>
                              <Pressable style={[styles.actionButton, styles.primaryButton]} onPress={() => handleTaskPress(task)}>
                                <Text style={styles.primaryButtonText}>
                                  Review Application
                                </Text>
                              </Pressable>
                              <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleViewDetails(task)}>
                                <Text style={styles.secondaryButtonText}>View Details</Text>
                                <Ionicons name="arrow-forward" size={16} color="#000" />
                              </Pressable>
                            </>
                          );
                        }
                        // Your open task with no applications yet
                        // Only show management buttons on Posted tab
                        if (activeFilter === 'Posted') {
                          return (
                            <>
                              <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleTaskPress(task)}>
                                <Text style={styles.secondaryButtonText}>View Applicants</Text>
                              </Pressable>
                              <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleEditTask(task)}>
                                <Text style={styles.secondaryButtonText}>Edit</Text>
                                <Ionicons name="create-outline" size={16} color="#000" />
                              </Pressable>
                            </>
                          );
                        }
                        // On All tab, show a simple view for your own open tasks
                        return (
                          <>
                            <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleEditTask(task)}>
                              <Text style={styles.secondaryButtonText}>Edit</Text>
                              <Ionicons name="create-outline" size={16} color="#000" />
                            </Pressable>
                            <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleViewDetails(task)}>
                              <Text style={styles.secondaryButtonText}>View Details</Text>
                              <Ionicons name="arrow-forward" size={16} color="#000" />
                            </Pressable>
                          </>
                        );
                      }

                      // ===== APPLICANT VIEW (you were accepted for this task) =====
                      if (isApprovedApplicant && task.status === 'in_progress') {
                        return (
                          <>
                            <Pressable style={[styles.actionButton, styles.primaryButton]} onPress={() => handleTaskPress(task)}>
                              <Text style={styles.primaryButtonText}>Start Task</Text>
                            </Pressable>
                            <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleTaskPress(task)}>
                              <Text style={styles.secondaryButtonText}>Chat</Text>
                              <Ionicons name="chatbubble-outline" size={16} color="#000" />
                            </Pressable>
                          </>
                        );
                      }

                      // ===== OTHER USERS' TASKS =====
                      // Your application was rejected
                      if (task.user_application_status === 'rejected') {
                        return (
                          <View style={styles.rejectedInfoBox}>
                            <Ionicons name="information-circle-outline" size={16} color="#888" />
                            <Text style={styles.rejectedInfoText}>
                              You weren't selected for this task. Try applying to other tasks!
                            </Text>
                          </View>
                        );
                      }
                      // Already applied to this task
                      if (task.user_has_applied && task.status === 'open') {
                        return (
                          <>
                            <Pressable style={[styles.actionButton, styles.secondaryButton]} disabled>
                              <Text style={styles.secondaryButtonText}>Applied</Text>
                            </Pressable>
                            <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleTaskPress(task)}>
                              <Text style={styles.secondaryButtonText}>View Details</Text>
                              <Ionicons name="arrow-forward" size={16} color="#000" />
                            </Pressable>
                          </>
                        );
                      }
                      // Open task you can apply to
                      if (task.status === 'open' && !task.user_has_applied) {
                        return (
                          <>
                            <Pressable style={[styles.actionButton, styles.primaryButton]} onPress={() => handleTaskPress(task)}>
                              <Text style={styles.primaryButtonText}>Apply</Text>
                            </Pressable>
                            <Pressable style={[styles.actionButton, styles.secondaryButton]} onPress={() => handleTaskPress(task)}>
                              <Text style={styles.secondaryButtonText}>View Details</Text>
                              <Ionicons name="arrow-forward" size={16} color="#000" />
                            </Pressable>
                          </>
                        );
                      }
                      return null;
                    })()}
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Task Details Modal */}
      <TaskDetailsModal
        visible={showTaskModal}
        task={selectedTask}
        onClose={() => setShowTaskModal(false)}
        onApply={handleApplyToTask}
        isApplying={isApplying}
        userCredits={userCredits}
        isOwner={selectedTask?.user_id === currentUserId}
      />

      {/* Notifications Modal */}
      <NotificationsModal
        visible={showNotifications}
        onClose={() => {
          setShowNotifications(false);
          fetchUnreadNotifications();
        }}
        userId={currentUserId}
      />

      {/* Approval Modal */}
      <ApprovalModal
        visible={showApprovalModal}
        task={selectedTask}
        onClose={() => setShowApprovalModal(false)}
        onApprove={handleApproveTask}
        onReject={handleRejectTask}
        isProcessing={isProcessing}
      />

      {/* Accepted Task Modal */}
      <AcceptedTaskModal
        visible={showAcceptedModal}
        task={selectedTask}
        onClose={() => setShowAcceptedModal(false)}
        isCreator={selectedTask?.user_id === currentUserId}
        currentUserId={currentUserId || undefined}
        onNavigateToChat={onNavigateToChat}
        onMarkComplete={handleMarkComplete}
        onRefreshTasks={fetchOtherUsersTasks}
        helperName={helperName}
        helperRating={helperRating}
      />

      {/* Proof Review Modal */}
      <ProofReviewModal
        visible={showProofReviewModal}
        task={selectedTask}
        helperName={helperName}
        onClose={() => setShowProofReviewModal(false)}
        onApprove={handleProofApprove}
        onReject={handleProofReject}
      />

      {/* Applications List Modal */}
      <ApplicationsListModal
        visible={showApplicationsModal}
        task={selectedTask}
        onClose={() => setShowApplicationsModal(false)}
        onRefresh={fetchOtherUsersTasks}
      />

      {/* Task Completion Modal */}
      <TaskCompletionModal
        visible={showTaskCompletionModal}
        task={selectedTask}
        onClose={() => {
          setShowTaskCompletionModal(false);
          setSelectedTask(null);
        }}
        onPaymentComplete={handlePaymentComplete}
      />

      {/* Payment Success Modal */}
      <PaymentSuccessModal
        visible={showPaymentSuccessModal}
        amount={selectedTask?.budget || 0}
        onRateHelper={handleRateHelper}
        onBackHome={handleBackHome}
      />

      {/* Rating Modal */}
      <RatingModal
        visible={showRatingModal}
        taskId={selectedTask?.id || ''}
        helperId={selectedTask?.applicant_id || ''}
        helperName={helperName}
        onClose={handleRatingClose}
        onSubmit={handleRatingSubmit}
      />

      {/* Edit Task Modal */}
      <EditTaskModal
        visible={showEditTaskModal}
        task={selectedTask}
        onClose={() => setShowEditTaskModal(false)}
        onSaved={() => {
          fetchOtherUsersTasks();
          showTaskNotification('Task Updated', 'Your task has been updated successfully');
        }}
      />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const getStyles = (dark: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: dark ? '#000' : '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  creditsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#CFF56A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  creditsText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  notificationButton: {
    padding: 4,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#FF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: dark ? '#fff' : '#000',
  },
  filterContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: dark ? '#333' : '#E0E0E0',
    overflow: 'hidden',
    backgroundColor: dark ? '#000' : '#fff',
  },
  filterTab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: dark ? '#000' : '#fff',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: dark ? '#333' : '#E0E0E0',
  },
  filterTabFirst: {
    borderTopLeftRadius: 11,
    borderBottomLeftRadius: 11,
  },
  filterTabLast: {
    borderRightWidth: 0,
    borderTopRightRadius: 11,
    borderBottomRightRadius: 11,
  },
  filterTabActive: {
    backgroundColor: '#D7F266',
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  filterTabTextActive: {
    color: dark ? '#000' : '#000',
  },
  taskGrid: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  taskCard: {
    width: '100%',
    backgroundColor: dark ? '#000' : '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: dark ? '#333' : '#E5E5E5',
    padding: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  taskHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2E7D32',
  },
  taskMeta: {
    flex: 1,
    marginRight: 4,
  },
  subsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'transparent',
    minWidth: 50,
  },
  subsAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: dark ? '#fff' : '#000',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 4,
  },
  primaryButton: {
    backgroundColor: '#000',
  },
  primaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  secondaryButton: {
    backgroundColor: dark ? '#111' : '#fff',
    borderWidth: 1,
    borderColor: dark ? '#333' : '#E0E0E0',
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
  },
  creatorName: {
    fontSize: 13,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 10,
    color: '#666',
  },
  metaDot: {
    fontSize: 10,
    color: '#666',
    marginHorizontal: 4,
  },
  taskContent: {
    paddingTop: 0,
    flex: 1,
  },
  newBadge: {
    backgroundColor: '#4CAF50',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    marginBottom: 10,
  },
  newBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },
  appliedBadge: {
    backgroundColor: '#2196F3',
  },
  appliedBadgeText: {
    color: '#fff',
  },
  awaitingBadge: {
    backgroundColor: '#FF9800',
  },
  awaitingBadgeText: {
    color: '#fff',
  },
  acceptedBadge: {
    backgroundColor: '#4CAF50',
  },
  acceptedBadgeText: {
    color: '#fff',
  },
  reviewProofBadge: {
    backgroundColor: '#9C27B0',
  },
  reviewProofBadgeText: {
    color: '#fff',
  },
  rejectedBadge: {
    backgroundColor: '#F44336',
  },
  rejectedBadgeText: {
    color: '#fff',
  },
  completedBadge: {
    backgroundColor: '#4CAF50',
  },
  completedBadgeText: {
    color: '#fff',
  },
  notSelectedBadge: {
    backgroundColor: '#757575',
  },
  notSelectedBadgeText: {
    color: '#fff',
  },
  rejectedInfoBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
  },
  rejectedInfoText: {
    flex: 1,
    fontSize: 12,
    color: '#666',
    lineHeight: 17,
  },
  positiveAmount: {
    color: '#4CAF50',
  },
  negativeAmount: {
    color: '#F44336',
  },
  toastContainer: {
    paddingHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  toastContent: {
    backgroundColor: '#E8F5E9',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  toastTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  toastTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: dark ? '#fff' : '#000',
    marginBottom: 4,
  },
  toastSubtitle: {
    fontSize: 13,
    color: '#666',
  },
  toastButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: dark ? '#111' : '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
    lineHeight: 22,
    marginTop: 6,
  },
  loadingText: {
    width: '100%',
    textAlign: 'center',
    fontSize: 14,
    color: '#666',
    marginTop: 20,
  },
  loader: {
    width: '100%',
    marginTop: 40,
  },
  emptyText: {
    width: '100%',
    textAlign: 'center',
    fontSize: 14,
    color: '#666',
    marginTop: 20,
  },
});
