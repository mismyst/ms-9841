import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { supabase } from '../../lib/supabase';

interface PostTaskScreenProps {
  onTaskPosted?: () => void;
}

export default function PostTaskScreen({ onTaskPosted }: PostTaskScreenProps) {
  const { darkMode } = useTheme();
  const styles = getStyles(darkMode);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [budget, setBudget] = useState('');
  const [location, setLocation] = useState('');
  const [deadlineDate, setDeadlineDate] = useState<Date | null>(null);
  const [deadlineTime, setDeadlineTime] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const formatDate = (date: Date | null) => {
    if (!date) return '';
    return date.toLocaleDateString('en-US', { 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  const formatTime = (time: Date | null) => {
    if (!time) return '';
    return time.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setDeadlineDate(selectedDate);
    }
  };

  const onTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (selectedTime) {
      setDeadlineTime(selectedTime);
    }
  };

  const handlePostTask = async () => {
    // Validation
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter what needs to be done');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Error', 'Please describe your task');
      return;
    }
    if (!category.trim()) {
      Alert.alert('Error', 'Please select a category/type of task');
      return;
    }
    if (!budget.trim() || isNaN(Number(budget))) {
      Alert.alert('Error', 'Please enter a valid budget');
      return;
    }
    if (!location.trim()) {
      Alert.alert('Error', 'Please select the location of the task');
      return;
    }

    // Combine date and time for deadline
    let deadline = null;
    if (deadlineDate) {
      const finalDate = new Date(deadlineDate);
      if (deadlineTime) {
        finalDate.setHours(deadlineTime.getHours());
        finalDate.setMinutes(deadlineTime.getMinutes());
      }
      deadline = finalDate.toISOString();
    }

    setIsLoading(true);
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        Alert.alert('Error', 'You must be logged in to post a task');
        return;
      }

      // Insert task
      const { data, error } = await supabase
        .from('tasks')
        .insert([
          {
            user_id: user.id,
            title: title.trim(),
            description: description.trim(),
            category: category.trim(),
            budget: parseFloat(budget),
            location: location.trim(),
            deadline: deadline,
            status: 'open',
          }
        ])
        .select();

      if (error) throw error;

      // Clear form
      setTitle('');
      setDescription('');
      setCategory('');
      setBudget('');
      setLocation('');
      setDeadlineDate(null);
      setDeadlineTime(null);

      Alert.alert('Success', 'Your task has been posted!', [
        {
          text: 'OK',
          onPress: () => {
            // Navigate back to Campus
            onTaskPosted?.();
          }
        }
      ]);
    } catch (error: any) {
      console.error('Error posting task:', error);
      Alert.alert('Error', error.message || 'Failed to post task');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaProvider style={styles.container}>
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      

      {/* LOADING OVERLAY */}
      <Modal transparent visible={isLoading} animationType="fade">
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#000" />
            <Text style={styles.loadingText}>Posting your task...</Text>
          </View>
        </View>
      </Modal>
      
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Post a Task</Text>
        <Pressable>
          <Ionicons name="help-circle-outline" size={24} color="#000" />
        </Pressable>
      </View>

      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* TITLE INPUT */}
        <TextInput
          style={styles.input}
          placeholder="What needs to be done?"
          placeholderTextColor="#999"
          value={title}
          onChangeText={setTitle}
        />

        {/* DESCRIPTION INPUT */}
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe your task..."
          placeholderTextColor="#999"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        {/* CATEGORY INPUT */}
        <TextInput
          style={styles.input}
          placeholder="Search a category/type of task..."
          placeholderTextColor="#999"
          value={category}
          onChangeText={setCategory}
        />

        {/* BUDGET INPUT */}
        <TextInput
          style={styles.input}
          placeholder="Set a budget for the task..."
          placeholderTextColor="#999"
          value={budget}
          onChangeText={setBudget}
          keyboardType="numeric"
        />

        {/* LOCATION INPUT */}
        <TextInput
          style={styles.input}
          placeholder="Select the location of the task..."
          placeholderTextColor="#999"
          value={location}
          onChangeText={setLocation}
        />

        {/* DEADLINE SECTION */}
        <Text style={styles.sectionLabel}>Set Deadline (Optional)</Text>

        {/* DATE PICKER */}
        <Pressable 
          style={styles.datePickerButton}
          onPress={() => setShowDatePicker(true)}
        >
          <Ionicons name="calendar-outline" size={20} color="#666" />
          <Text style={styles.datePickerText}>
            {deadlineDate ? formatDate(deadlineDate) : 'Select Date'}
          </Text>
        </Pressable>

        {showDatePicker && (
          <DateTimePicker
            value={deadlineDate || new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onDateChange}
            minimumDate={new Date()}
          />
        )}

        {/* TIME PICKER */}
        <Pressable 
          style={styles.datePickerButton}
          onPress={() => setShowTimePicker(true)}
        >
          <Ionicons name="time-outline" size={20} color="#666" />
          <Text style={styles.datePickerText}>
            {deadlineTime ? formatTime(deadlineTime) : 'Select Time'}
          </Text>
        </Pressable>

        {showTimePicker && (
          <DateTimePicker
            value={deadlineTime || new Date()}
            mode="time"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onTimeChange}
          />
        )}

        {/* POST BUTTON */}
        <Pressable
          style={[styles.postButton, isLoading && styles.postButtonDisabled]}
          onPress={handlePostTask}
          disabled={isLoading}
        >
          <Text style={styles.postButtonText}>Post Task</Text>
        </Pressable>
      </ScrollView>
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
    borderBottomWidth: 1,
    borderBottomColor: dark ? '#333' : '#E0E0E0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: dark ? '#fff' : '#000',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  input: {
    backgroundColor: dark ? '#111' : '#fff',
    borderWidth: 1,
    borderColor: dark ? '#333' : '#E0E0E0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: dark ? '#fff' : '#000',
    marginBottom: 12,
  },
  textArea: {
    height: 100,
    paddingTop: 14,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
    marginTop: 8,
    marginBottom: 12,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: dark ? '#111' : '#fff',
    borderWidth: 1,
    borderColor: dark ? '#333' : '#E0E0E0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    gap: 12,
  },
  datePickerText: {
    fontSize: 14,
    color: dark ? '#fff' : '#000',
  },
  postButton: {
    backgroundColor: dark ? '#fff' : '#000',
    paddingVertical: 16,
    borderRadius: 30,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  postButtonText: {
    color: dark ? '#000' : '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  postButtonDisabled: {
    opacity: 0.6,
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    backgroundColor: dark ? '#111' : '#fff',
    borderRadius: 16,
    paddingVertical: 32,
    paddingHorizontal: 40,
    alignItems: 'center',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: '600',
    color: dark ? '#fff' : '#000',
    marginTop: 8,
  },
});
