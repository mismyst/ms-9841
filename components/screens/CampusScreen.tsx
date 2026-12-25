import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import LocationIcon from '../../assets/images/location.svg';
import { useTheme } from '../../context/ThemeContext';
import { supabase } from '../../lib/supabase';
import LeaderBoardModal from '../LeaderBoardModal';
import NotificationsModal from '../NotificationsModal';
import SuburnIcon from '../SuburnIcon';
import TaskDetailsModal from '../TaskDetailsModal';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 56) / 2;

// Placeholder images - cycle through these for different task categories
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
  created_at: string;
  creator_name: string;
  user_id: string;
  applicant_id?: string | null;
  application_status?: string | null;
}

interface CampusScreenProps {
  onRefresh?: boolean;
  onNavigateToTasks?: () => void;
  onNavigateToPost?: () => void;
}

export default function CampusScreen({ onRefresh, onNavigateToTasks, onNavigateToPost }: CampusScreenProps = {}) {
  const { darkMode } = useTheme();
  const styles = getStyles(darkMode);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [userCollege, setUserCollege] = useState<string>('University');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState({ title: '', subtitle: '' });
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [userCredits, setUserCredits] = useState(500);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([
      fetchTasks(),
      fetchUnreadNotifications(),
      fetchUserCredits(),
    ]);
    setIsRefreshing(false);
  };

  useEffect(() => {
    getCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUserId && userCollege !== 'University') {
      fetchTasks();
      fetchUnreadNotifications();
      fetchUserCredits();
    }
  }, [onRefresh, currentUserId, userCollege]);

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
      
      // Fetch user's college/university and credits
      const { data: profileData } = await supabase
        .from('profiles')
        .select('college, credits')
        .eq('id', user.id)
        .single();
      
      console.log('Current user profile data:', profileData);
      
      if (profileData?.college) {
        setUserCollege(profileData.college);
        console.log('Set user college to:', profileData.college);
      }
      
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

  const fetchTasks = async () => {
    if (!currentUserId || !userCollege || userCollege === 'University') return;
    
    setLoading(true);
    try {
      console.log('Fetching tasks for college:', userCollege);
      console.log('College length:', userCollege.length);
      console.log('College charCodes:', userCollege.split('').map(c => c.charCodeAt(0)));
      console.log('Current user ID:', currentUserId);
      
      // First, get all profiles to see what's in the database
      const { data: allProfiles, error: allError } = await supabase
        .from('profiles')
        .select('*');
      
      console.log('All profiles in database:', allProfiles);
      console.log('Total profiles count:', allProfiles?.length);
      
      if (allProfiles) {
        allProfiles.forEach(profile => {
          console.log('Profile:', {
            id: profile.id,
            name: `${profile.first_name} ${profile.last_name}`,
            college: profile.college,
            collegeMatch: profile.college === userCollege
          });
        });
      }
      
      // Now get profiles from the same college (excluding current user)
      const { data: sameCollegeProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, college')
        .ilike('college', userCollege)
        .neq('id', currentUserId);

      if (profilesError) {
        console.error('Profiles error:', profilesError);
        throw profilesError;
      }

      console.log('Same college profiles found:', sameCollegeProfiles?.length);
      console.log('Same college profiles:', sameCollegeProfiles);

      if (!sameCollegeProfiles || sameCollegeProfiles.length === 0) {
        setTasks([]);
        setLoading(false);
        return;
      }

      // Get user IDs from same college
      const sameCollegeUserIds = sameCollegeProfiles.map(profile => profile.id);
      console.log('Same college user IDs:', sameCollegeUserIds);

      // Fetch task IDs the current user has already applied to
      const { data: appliedData } = await supabase
        .from('task_applications')
        .select('task_id')
        .eq('applicant_id', currentUserId);

      const appliedTaskIds = new Set((appliedData || []).map((a: any) => a.task_id));

      // Now fetch tasks posted by those users
      const { data: tasksData, error: tasksError } = await supabase
        .from('tasks')
        .select('*')
        .eq('status', 'open')
        .in('user_id', sameCollegeUserIds)
        .order('created_at', { ascending: false });

      if (tasksError) throw tasksError;

      console.log('Tasks from same college users:', tasksData?.length);

      if (!tasksData || tasksData.length === 0) {
        setTasks([]);
        setLoading(false);
        return;
      }

      // Create a map of user_id to profile
      const profilesMap = new Map(
        sameCollegeProfiles.map(profile => [profile.id, profile])
      );

      const formattedTasks = tasksData
        .filter((task: any) => !appliedTaskIds.has(task.id))
        .map((task: any) => {
        const profile = profilesMap.get(task.user_id);
        return {
          id: task.id,
          title: task.title,
          description: task.description,
          category: task.category,
          budget: task.budget,
          location: task.location,
          created_at: task.created_at,
          creator_name: profile ? `${profile.first_name} ${profile.last_name}` : 'Unknown',
          user_id: task.user_id,
          applicant_id: task.applicant_id,
          application_status: task.application_status,
        };
      });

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
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const handleApplyToTask = async () => {
    if (!selectedTask || !currentUserId) return;

    // Check if user has enough credits
    if (userCredits < selectedTask.budget) {
      showTaskNotification('Insufficient Credits', `You need ${selectedTask.budget} credits to apply`);
      return;
    }

    setIsApplying(true);
    try {
      // Create application in task_applications table (multi-application system)
      const { data: applicationData, error: applicationError } = await supabase
        .from('task_applications')
        .insert({
          task_id: selectedTask.id,
          applicant_id: currentUserId,
          status: 'pending',
        })
        .select()
        .single();

      if (applicationError) {
        // Check if it's a duplicate application error
        if (applicationError.code === '23505') {
          showTaskNotification('Already Applied', 'You have already applied to this task');
          return;
        }
        throw applicationError;
      }

      // Deduct credits from user and move to escrow (credits_held)
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('credits, credits_held')
        .eq('id', currentUserId)
        .single();

      if (profileError) throw profileError;

      const newCredits = userCredits - selectedTask.budget;
      const newCreditsHeld = (profileData.credits_held || 0) + selectedTask.budget;

      const { error: creditsError } = await supabase
        .from('profiles')
        .update({ 
          credits: newCredits,
          credits_held: newCreditsHeld
        })
        .eq('id', currentUserId);

      if (creditsError) throw creditsError;

      // Create a notification for the task creator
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
        // Don't throw - application was successful
      }

      // Update local credits
      setUserCredits(newCredits);

      // Show success notification
      showTaskNotification('Application Submitted!', `You applied for '${selectedTask.title}'`);

      // Refresh tasks list
      fetchTasks();
      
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

  // Example: Listen for task posted/accepted events
  useEffect(() => {
    const checkForNotifications = async () => {
      if (!currentUserId) return;
      
      // Check for recently posted tasks (example)
      // You can expand this to check for accepted tasks
      const { data: recentTasks } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', currentUserId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (recentTasks && recentTasks.length > 0) {
        const latestTask = recentTasks[0];
        const taskAge = new Date().getTime() - new Date(latestTask.created_at).getTime();
        
        // If task was created in last 10 seconds, show notification
        if (taskAge < 10000) {
          showTaskNotification(
            'Task Posted!',
            `Your task '${latestTask.title}' has been posted.`
          );
        }
      }
    };

    if (currentUserId) {
      checkForNotifications();
    }
  }, [currentUserId, tasks]);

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
        <View style={styles.headerLeft}>
          <LocationIcon width={24} height={24} style={styles.locationIcon} />
          <View style={styles.universityInfo}>
            <View style={styles.universityNameRow}>
              <Text style={styles.universityName}>{userCollege}</Text>
              
            </View>
            
          </View>
        </View>
        <View style={styles.headerRight}>
          {/* Credits pill — tap to open leaderboard */}
          <Pressable
            style={styles.creditsContainer}
            onPress={() => setShowLeaderboard(true)}
          >
            <Ionicons name="bar-chart" size={20} color="#000" />
            
          </Pressable>
          <Pressable 
            style={styles.notificationButton}
            onPress={() => {
              setShowNotifications(true);
              fetchUnreadNotifications();
            }}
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

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={darkMode ? '#fff' : '#000'}
            colors={['#000']}
          />
        }
      >
        {/* TOP ACTION CARDS */}
        <View style={styles.actionCards}>
          <Pressable style={[styles.actionCard, { backgroundColor: '#CFF56A' }]} onPress={onNavigateToTasks}>
            <Text style={styles.actionTitle}>Earn Money</Text>
            <Text style={styles.actionSubtitle}>Complete your{"\n"}tasks and earn.</Text>
            <Ionicons name="arrow-forward" size={20} color="#000" style={styles.actionIcon} />
            <Image 
              source={require('../../assets/images/money.png')} 
              style={styles.actionImage}
              resizeMode="contain"
            />
          </Pressable>

          <Pressable style={[styles.actionCard, { backgroundColor: '#2D2D2D' }]} onPress={onNavigateToPost}>
            <Text style={[styles.actionTitle, { color: '#fff' }]}>Post Tasks</Text>
            <Text style={[styles.actionSubtitle, { color: '#999' }]}>Request help{"\n"}from students.</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" style={styles.actionIcon} />
            <Image 
              source={require('../../assets/images/handimg.png')} 
              style={styles.actionImage}
              resizeMode="contain"
            />
          </Pressable>
        </View>

        {/* TOAST NOTIFICATION */}
        {showToast && (
          <View style={styles.toastContainer}>
            <View style={styles.toastContent}>
              <View style={styles.toastTextContainer}>
                <Text style={styles.toastTitle}>{toastMessage.title}</Text>
                <Text style={styles.toastSubtitle}>{toastMessage.subtitle}</Text>
              </View>
              <Pressable style={styles.toastButton} onPress={() => setShowToast(false)}>
                <Ionicons
  name="arrow-up"
  size={20}
  color="#faf4f4"
  style={{
    transform: [{ rotate: '45deg' }]
  }}
/>
              </Pressable>
            </View>
          </View>
        )}

        {/* NEARBY TASKS SECTION */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby Tasks</Text>
          <Pressable>
            <Ionicons name="funnel" size={20} color="#666" />
          </Pressable>
        </View>

        {/* TASK GRID */}
        <View style={styles.taskGrid}>
          {loading ? (
            <ActivityIndicator size="large" color="#000" style={styles.loader} />
          ) : tasks.length === 0 ? (
            <Text style={styles.emptyText}>No tasks available</Text>
          ) : (
            tasks.map((task, index) => (
              <View key={task.id} style={styles.taskCard}>
                {/* Title and Price Header */}
                <View style={styles.taskTitleRow}>
                  <Text style={styles.taskTitle} numberOfLines={1}>
                    {task.title}
                  </Text>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{getInitials(task.creator_name)}</Text>
                  </View>
                </View>
                
               <View style={styles.priceContainer}>
  <SuburnIcon size={20} />
  <Text style={styles.taskPrice}>{task.budget}</Text>
</View>
                
                {/* Date, Location, Time */}
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>{new Date(task.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Text>
                  <Text style={styles.metaDot}>•</Text>
                  <Text style={styles.metaText}>{task.location}</Text>
                  <Text style={styles.metaDot}>•</Text>
                  <Text style={styles.metaText}>{getTimeAgo(task.created_at)}</Text>
                </View>
                
                {/* NEW TASK Badge */}
                <View style={styles.newBadgeRow}>
                  <View style={styles.greenDot} />
                  <Text style={styles.newBadgeText}>NEW TASK</Text>
                </View>
                
                {/* Action Buttons */}
                <View style={styles.buttonRow}>
                  <Pressable 
                    style={[styles.applyButton, task.application_status === 'applied' && styles.appliedButton]}
                    onPress={() => handleTaskPress(task)}
                    disabled={task.application_status === 'applied'}
                  >
                    <Text style={[styles.applyButtonText, task.application_status === 'applied' && styles.appliedButtonText]}>
                      {task.application_status === 'applied' ? 'Applied' : 'Apply'}
                    </Text>
                  </Pressable>
                  <Pressable 
                    style={styles.detailsButton}
                    onPress={() => handleTaskPress(task)}
                  >
                    <Text style={styles.detailsButtonText}>View Details</Text>
                    <Ionicons name="chevron-forward" size={16} color="#000" />
                  </Pressable>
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

      {/* Leaderboard Modal */}
      <LeaderBoardModal
        visible={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        currentUserId={currentUserId}
        userCredits={userCredits}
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
    backgroundColor: dark ? '#000' : '#fff',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  locationIcon: {
    marginRight: 8,
  },
  universityInfo: {
    flex: 1,
  },
  universityNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  universityName: {
    fontSize: 18,
    fontWeight: '700',
    color: dark ? '#fff' : '#000',
  },
  universityAddress: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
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
    height: 15,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  actionCards: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 8,
  },
  actionCard: {
    flex: 1,
    padding: 20,
    borderRadius: 16,
    minHeight: 160,
    position: 'relative',
    overflow: 'hidden',
  },
  actionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#000',
    marginBottom: 6,
  },
  actionSubtitle: {
    fontSize: 13,
    color: '#333',
    lineHeight: 18,
  },
  actionIcon: {
    position: 'absolute',
    bottom: 20,
    left: 20,
  },
  actionImage: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 120,
    height: 120,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: dark ? '#fff' : '#000',
  },
  taskGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
    paddingBottom: 24,
  },
  taskCard: {
    width: '100%',
    backgroundColor: dark ? '#000' : '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: dark ? '#333' : '#E0E0E0',
    padding: 16,
    marginBottom: 12,
  },
  taskTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  taskTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: dark ? '#fff' : '#000',
    flex: 1,
    marginRight: 12,
  },
  taskPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
    marginLeft: 4,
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  metaText: {
    fontSize: 12,
    color: '#666',
  },
  metaDot: {
    fontSize: 12,
    color: '#666',
    marginHorizontal: 6,
  },
  newBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
    marginRight: 8,
  },
  newBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4CAF50',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  applyButton: {
    flex: 1,
    backgroundColor: '#2D2D2D',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  detailsButton: {
    flex: 1,
    backgroundColor: dark ? '#000' : '#fff',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: dark ? '#333' : '#E0E0E0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  detailsButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
  },
  appliedButton: {
    backgroundColor: '#E0E0E0',
  },
  appliedButtonText: {
    color: '#666',
  },
  toastContainer: {
    paddingHorizontal: 16,
    marginTop: 16,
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
    color: '#000',
    marginBottom: 4,
  },
  toastSubtitle: {
    fontSize: 13,
    color: '#666',
  },
  toastButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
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
  priceContainer: {
  flexDirection: 'row',
  alignItems: 'center',
},


});
