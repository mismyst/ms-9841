import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

const TABS = [
  { name: 'Campus', icon: 'home-outline' },
  { name: 'Tasks', icon: 'game-controller-outline' },
  { name: 'Post', icon: 'add' },
  { name: 'Chat', icon: 'chatbubble-outline' },
  { name: 'Profile', icon: 'person-outline' },
] as const;

type TabName = 'Campus' | 'Tasks' | 'Post' | 'Chat' | 'Profile';

interface BottomNavProps {
  active?: TabName;
  onTabPress?: (tab: TabName) => void;
}

export default function BottomNav({ active = 'Campus', onTabPress }: BottomNavProps) {
  const insets = useSafeAreaInsets();
  const { darkMode } = useTheme();
  return (
    <View style={[styles.container, {
      paddingBottom: insets.bottom,
      height: 60 + insets.bottom,
      backgroundColor: darkMode ? '#000' : '#FFFFFF',
      borderTopColor: darkMode ? '#333' : '#EAEAEA',
    }]}>
      {TABS.map((tab) => {
        const isActive = active === tab.name;

        return (
          <Pressable 
            key={tab.name} 
            style={styles.item}
            onPress={() => onTabPress?.(tab.name as TabName)}
          >
            <Ionicons
              name={tab.icon}
              size={tab.name === 'Post' ? 28 : 24}
              color={isActive ? '#D7F266' : '#9E9E9E'}
            />
            <Text
              style={[
                styles.label,
                { color: isActive ? (darkMode ? '#D7F266' : '#000') : '#9E9E9E' },
              ]}
            >
              {tab.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    height: 64,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#EAEAEA',
    backgroundColor: '#FFFFFF',
  },
  item: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
  },
});