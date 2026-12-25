import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

export type FlowAlertType = 'success' | 'error' | 'info';

interface FlowAlertProps {
  visible: boolean;
  type: FlowAlertType;
  title: string;
  message?: string;
  onDismiss: () => void;
  autoDismissMs?: number;
}

const CONFIGS = {
  success: { accent: '#CFF56A', icon: 'checkmark-circle' as const },
  error:   { accent: '#FF5A5A', icon: 'close-circle'     as const },
  info:    { accent: '#60B4FF', icon: 'information-circle' as const },
};

export default function FlowAlert({
  visible,
  type,
  title,
  message,
  onDismiss,
  autoDismissMs = 3500,
}: FlowAlertProps) {
  const translateY = useRef(new Animated.Value(-140)).current;
  const opacity    = useRef(new Animated.Value(0)).current;
  const timerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      if (timerRef.current) clearTimeout(timerRef.current);

      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 80,
          friction: 12,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();

      timerRef.current = setTimeout(dismiss, autoDismissMs);
    } else {
      // instant reset (e.g. when parent sets visible=false after navigating)
      translateY.setValue(-140);
      opacity.setValue(0);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [visible]);

  const dismiss = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    Animated.parallel([
      Animated.timing(translateY, { toValue: -140, duration: 280, useNativeDriver: true }),
      Animated.timing(opacity,    { toValue: 0,    duration: 220, useNativeDriver: true }),
    ]).start(() => onDismiss());
  };

  if (!visible) return null;

  const { accent, icon } = CONFIGS[type];

  return (
    <Animated.View
      style={[styles.wrapper, { transform: [{ translateY }], opacity }]}
      pointerEvents="box-none"
    >
      <Pressable style={[styles.card, { borderLeftColor: accent }]} onPress={dismiss}>
        <View style={[styles.iconCircle, { backgroundColor: accent + '28' }]}>
          <Ionicons name={icon} size={24} color={accent} />
        </View>
        <View style={styles.textBlock}>
          <Text style={styles.titleText}>{title}</Text>
          {!!message && <Text style={styles.messageText}>{message}</Text>}
        </View>
        <Ionicons name="close" size={18} color="#888" />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 56,
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  card: {
    backgroundColor: '#1C1C1E',
    borderRadius: 18,
    borderLeftWidth: 4,
    paddingVertical: 14,
    paddingRight: 16,
    paddingLeft: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 18,
    elevation: 14,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  textBlock: {
    flex: 1,
    gap: 3,
  },
  titleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  messageText: {
    fontSize: 13,
    color: '#AAAAAA',
    lineHeight: 18,
  },
});
