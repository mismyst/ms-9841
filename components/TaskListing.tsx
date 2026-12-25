import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from '../context/ThemeContext';
import BottomNav from './BottomNav';
import CampusScreen from './screens/CampusScreen';
import ChatScreen from './screens/ChatScreen';
import PostTaskScreen from './screens/PostTaskScreen';
import ProfileScreen from './screens/ProfileScreen';
import TasksScreen from './screens/TasksScreen';

type ActiveTab = 'Campus' | 'Tasks' | 'Post' | 'Chat' | 'Profile';

export default function TaskListing() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('Campus');
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const handleTabPress = (tab: ActiveTab) => {
    console.log('Tab pressed:', tab);
    setActiveTab(tab);
    // Refresh Campus when navigating back to it
    if (tab === 'Campus') {
      setRefreshKey(prev => prev + 1);
    }
  };

  const handleTaskPosted = () => {
    setActiveTab('Campus');
    setRefreshKey(prev => prev + 1);
  };

  const handleNavigateToChat = (taskId: string) => {
    console.log('Navigating to chat for task:', taskId);
    setActiveTaskId(taskId);
    setActiveTab('Chat');
  };

  const renderScreen = () => {
    console.log('Rendering screen:', activeTab);
    switch (activeTab) {
      case 'Campus':
        return (
          <CampusScreen
            key={refreshKey}
            onNavigateToTasks={() => setActiveTab('Tasks')}
            onNavigateToPost={() => setActiveTab('Post')}
          />
        );
      case 'Tasks':
        return <TasksScreen onNavigateToChat={handleNavigateToChat} />;
      case 'Post':
        return <PostTaskScreen onTaskPosted={handleTaskPosted} />;
      case 'Chat':
        return <ChatScreen taskId={activeTaskId} />;
      case 'Profile':
        return <ProfileScreen />;
      default:
        return (
          <CampusScreen
            onNavigateToTasks={() => setActiveTab('Tasks')}
            onNavigateToPost={() => setActiveTab('Post')}
          />
        );
    }
  };

  return (
    <ThemeProvider>
    <SafeAreaProvider>
    <View style={{ flex: 1 }}>
      {/* MAIN CONTENT */}
      <View style={{ flex: 1 }}>
        {renderScreen()}
      </View>

      {/* NAV BAR */}
      <BottomNav  active={activeTab} onTabPress={handleTabPress} />
    </View>
    </SafeAreaProvider>
    </ThemeProvider>
  );
}