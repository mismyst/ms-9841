import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { supabase } from '../../lib/supabase';

interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  sent_at: string;
}

interface Conversation {
  id: string;
  task_id: string;
  creator_id: string;
  helper_id: string;
  created_at: string;
  task_title?: string;
  other_user_name?: string;
  last_message?: string;
}

interface ChatScreenProps {
  taskId?: string | null;
}

export default function ChatScreen({ taskId }: ChatScreenProps) {
  const { darkMode } = useTheme();
  const styles = getStyles(darkMode);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const channelRef = useRef<any>(null);

  useEffect(() => {
    getCurrentUser();
    
    return () => {
      // Cleanup subscription on unmount
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (currentUserId) {
      if (taskId) {
        // Direct navigation to specific task chat
        loadConversationByTaskId(taskId);
      } else {
        // Show conversation list
        loadConversations();
      }
    }
  }, [currentUserId, taskId]);

  useEffect(() => {
    if (selectedConversation && currentUserId) {
      loadMessages();
      subscribeToMessages();
    }
    
    return () => {
      // Cleanup subscription when conversation changes
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [selectedConversation?.id]);

  const getCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.id) {
      setCurrentUserId(user.id);
    }
  };

  const loadConversationByTaskId = async (taskIdParam: string) => {
    try {
      setLoading(true);
      
      // Fetch conversation for this task
      const { data: convData, error: convError } = await supabase
        .from('conversations')
        .select('*')
        .eq('task_id', taskIdParam)
        .single();

      if (convError) {
        console.error('Error loading conversation:', convError);
        
        // If conversation doesn't exist, show helpful error
        if (convError.code === 'PGRST116') {
          console.log('Conversation not found for task. It may not have been created yet.');
        }
        
        setLoading(false);
        return;
      }

      if (convData) {
        // Fetch task details separately
        const { data: taskData } = await supabase
          .from('tasks')
          .select('title')
          .eq('id', taskIdParam)
          .single();

        // Get other user's name
        const otherUserId = convData.creator_id === currentUserId 
          ? convData.helper_id 
          : convData.creator_id;

        const { data: profileData } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', otherUserId)
          .single();

        const conversation: Conversation = {
          ...convData,
          task_title: taskData?.title || 'Task',
          other_user_name: profileData 
            ? `${profileData.first_name} ${profileData.last_name}`
            : 'Unknown',
        };

        setSelectedConversation(conversation);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error loading conversation by task ID:', error);
      setLoading(false);
    }
  };

  const loadConversations = async () => {
    try {
      setLoading(true);
      
      const { data: convData, error } = await supabase
        .from('conversations')
        .select('*')
        .or(`creator_id.eq.${currentUserId},helper_id.eq.${currentUserId}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (convData && convData.length > 0) {
        // Fetch other users' names and task details
        const conversationsWithNames = await Promise.all(
          convData.map(async (conv) => {
            const otherUserId = conv.creator_id === currentUserId 
              ? conv.helper_id 
              : conv.creator_id;

            // Fetch task details
            const { data: taskData } = await supabase
              .from('tasks')
              .select('title')
              .eq('id', conv.task_id)
              .single();

            const { data: profileData } = await supabase
              .from('profiles')
              .select('first_name, last_name')
              .eq('id', otherUserId)
              .single();

            // Get last message
            const { data: lastMsg } = await supabase
              .from('messages')
              .select('content')
              .eq('conversation_id', conv.id)
              .order('sent_at', { ascending: false })
              .limit(1)
              .single();

            return {
              ...conv,
              task_title: taskData?.title || 'Task',
              other_user_name: profileData 
                ? `${profileData.first_name} ${profileData.last_name}`
                : 'Unknown',
              last_message: lastMsg?.content || 'No messages yet',
            };
          })
        );

        setConversations(conversationsWithNames);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error loading conversations:', error);
      setLoading(false);
    }
  };

  const loadMessages = async () => {
    if (!selectedConversation) return;

    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', selectedConversation.id)
        .order('sent_at', { ascending: true });

      if (error) throw error;

      setMessages(data || []);
      
      // Scroll to bottom after loading messages
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const subscribeToMessages = () => {
    if (!selectedConversation) return;

    // Remove existing channel if any
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    // Subscribe to new messages
    const channel = supabase
      .channel(`messages:${selectedConversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedConversation.id}`,
        },
        (payload) => {
          console.log('New message received:', payload);
          const newMessage = payload.new as Message;
          setMessages((prev) => [...prev, newMessage]);
          
          // Scroll to bottom when new message arrives
          setTimeout(() => {
            flatListRef.current?.scrollToEnd({ animated: true });
          }, 100);
        }
      )
      .subscribe();

    channelRef.current = channel;
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedConversation || !currentUserId || sending) return;

    const messageContent = messageInput.trim();
    setMessageInput(''); // Clear input immediately for better UX
    setSending(true);

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: selectedConversation.id,
          sender_id: currentUserId,
          content: messageContent,
        });

      if (error) throw error;

      // Message will be added via real-time subscription
    } catch (error) {
      console.error('Error sending message:', error);
      // Restore message on error
      setMessageInput(messageContent);
    } finally {
      setSending(false);
    }
  };

  const handleBackToList = () => {
    setSelectedConversation(null);
    setMessages([]);
    loadConversations();
  };

  const getInitials = (name: string) => {
    const names = name.trim().split(' ');
    if (names.length >= 2) {
      return (names[0][0] + names[names.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isMine = item.sender_id === currentUserId;

    return (
      <View style={[styles.messageRow, isMine && styles.messageRowMine]}>
        <View style={[styles.messageBubble, isMine && styles.messageBubbleMine]}>
          <Text style={[styles.messageText, isMine && styles.messageTextMine]}>
            {item.content}
          </Text>
          <Text style={[styles.messageTime, isMine && styles.messageTimeMine]}>
            {formatTime(item.sent_at)}
          </Text>
        </View>
      </View>
    );
  };

  const renderConversationItem = ({ item }: { item: Conversation }) => {
    return (
      <Pressable
        style={styles.conversationItem}
        onPress={() => setSelectedConversation(item)}
      >
        <View style={styles.conversationAvatar}>
          <Text style={styles.conversationAvatarText}>
            {getInitials(item.other_user_name || 'U')}
          </Text>
        </View>
        <View style={styles.conversationDetails}>
          <Text style={styles.conversationName}>{item.other_user_name}</Text>
          <Text style={styles.conversationTask} numberOfLines={1}>
            {item.task_title}
          </Text>
          <Text style={styles.conversationLastMessage} numberOfLines={1}>
            {item.last_message}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#999" />
      </Pressable>
    );
  };

  // Loading state
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={darkMode ? '#000' : '#fff'} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={darkMode ? '#fff' : '#000'} />
        </View>
      </SafeAreaView>
    );
  }

  // Conversation List View
  if (!selectedConversation) {
    return (
      <SafeAreaProvider style={styles.container}>
        <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={darkMode ? '#000' : '#fff'} />
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>

        
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Chats</Text>
        </View>

        {conversations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubbles-outline" size={64} color="#ccc" />
            <Text style={styles.emptyTitle}>No conversations yet</Text>
            <Text style={styles.emptySubtitle}>
              When you accept a task, you'll be able to chat here
            </Text>
          </View>
        ) : (
          <FlatList
            data={conversations}
            renderItem={renderConversationItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.conversationList}
          />
        )}
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  // Chat Thread View
  return (
    <SafeAreaProvider style={styles.container}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} backgroundColor={darkMode ? '#000' : '#fff'} />
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      
      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Chat Header */}
        <View style={styles.chatHeader}>
          <Pressable onPress={handleBackToList} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={darkMode ? '#fff' : '#000'} />
          </Pressable>
          <View style={styles.chatHeaderAvatar}>
            <Text style={styles.chatHeaderAvatarText}>
              {getInitials(selectedConversation.other_user_name || 'U')}
            </Text>
          </View>
          <View style={styles.chatHeaderInfo}>
            <Text style={styles.chatHeaderName}>{selectedConversation.other_user_name}</Text>
            <Text style={styles.chatHeaderTask} numberOfLines={1}>
              {selectedConversation.task_title}
            </Text>
          </View>
          <View style={{ width: 24 }} />
        </View>

        {/* Messages List */}
        {messages.length === 0 ? (
          <View style={styles.emptyMessagesContainer}>
            <Text style={styles.emptyMessagesText}>
              No messages yet. Say hello! 👋
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          />
        )}

        {/* Message Input */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor="#999"
            value={messageInput}
            onChangeText={setMessageInput}
            multiline
            maxLength={500}
          />
          <Pressable
            style={[styles.sendButton, (!messageInput.trim() || sending) && styles.sendButtonDisabled]}
            onPress={handleSendMessage}
            disabled={!messageInput.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={20} color="#fff" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const getStyles = (dark: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: dark ? '#1A1A1A' : '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: dark ? '#2E2E2E' : '#E5E5E5',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: dark ? '#fff' : '#000',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  conversationList: {
    padding: 16,
  },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: dark ? '#2C2C2C' : '#F8F8F8',
    borderRadius: 12,
    marginBottom: 8,
  },
  conversationAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  conversationAvatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#CFF56A',
  },
  conversationDetails: {
    flex: 1,
  },
  conversationName: {
    fontSize: 16,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
    marginBottom: 2,
  },
  conversationTask: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  conversationLastMessage: {
    fontSize: 13,
    color: '#999',
  },
  chatContainer: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: dark ? '#2E2E2E' : '#E5E5E5',
  },
  backButton: {
    padding: 4,
  },
  chatHeaderInfo: {
    flex: 1,
    marginLeft: 10,
  },
  chatHeaderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  chatHeaderAvatarText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#CFF56A',
  },
  chatHeaderName: {
    fontSize: 16,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
  },
  chatHeaderTask: {
    fontSize: 12,
    color: '#666',
  },
  emptyMessagesContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyMessagesText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  messageRow: {
    marginVertical: 4,
    alignItems: 'flex-start',
  },
  messageRowMine: {
    alignItems: 'flex-end',
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: dark ? '#2E2E2E' : '#F0F0F0',
  },
  messageBubbleMine: {
    backgroundColor: dark ? '#444444' : '#000',
  },
  messageText: {
    fontSize: 15,
    color: dark ? '#fff' : '#000',
    marginBottom: 4,
  },
  messageTextMine: {
    color: '#fff',
  },
  messageTime: {
    fontSize: 11,
    color: dark ? '#aaa' : '#666',
  },
  messageTimeMine: {
    color: '#CFF56A',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: dark ? '#2E2E2E' : '#E5E5E5',
    backgroundColor: dark ? '#1A1A1A' : '#fff',
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: dark ? '#2C2C2C' : '#F5F5F5',
    borderRadius: 20,
    fontSize: 15,
    color: dark ? '#fff' : '#000',
    marginRight: 8,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});
