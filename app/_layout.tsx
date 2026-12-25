import { useThemeColor } from '@/hooks/use-theme-color';
import { Stack } from 'expo-router';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  const backgroundColor = useThemeColor({}, 'background');

  return (
    <SafeAreaProvider style={[styles.wrapper, { backgroundColor }]}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
      </Stack>
    </SafeAreaProvider >
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    
  },
});