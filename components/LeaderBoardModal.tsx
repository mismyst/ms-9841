import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import SuburnIcon from './SuburnIcon';

interface LeaderEntry {
  id: string;
  first_name: string;
  last_name: string;
  credits: number;
  tasks_done: number;
}

interface LeaderBoardModalProps {
  visible: boolean;
  onClose: () => void;
  currentUserId?: string | null;
  userCredits?: number;
}

type TimePeriod = 'Day' | 'Week' | 'Month' | 'Year';

export default function LeaderBoardModal({
  visible,
  onClose,
  currentUserId,
  userCredits = 0,
}: LeaderBoardModalProps) {
  const [entries, setEntries] = useState<LeaderEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [activePeriod, setActivePeriod] = useState<TimePeriod>('Week');
  const { darkMode } = useTheme();
  const styles = getStyles(darkMode);

  useEffect(() => {
    if (visible) {
      fetchLeaderboard();
    }
  }, [visible, activePeriod]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, credits')
        .order('credits', { ascending: false })
        .limit(20);

      if (error) throw error;

      // Fetch tasks_done (as helper) for each profile
      const enriched: LeaderEntry[] = await Promise.all(
        (data || []).map(async (p) => {
          const { count } = await supabase
            .from('tasks')
            .select('*', { count: 'exact', head: true })
            .eq('applicant_id', p.id)
            .eq('status', 'completed');
          return {
            id: p.id,
            first_name: p.first_name || 'Unknown',
            last_name: p.last_name || '',
            credits: p.credits || 0,
            tasks_done: count || 0,
          };
        })
      );

      setEntries(enriched);
    } catch (e) {
      console.error('Error fetching leaderboard:', e);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (first: string, last: string) =>
    `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase();

  const getFullName = (first: string, last: string) =>
    `${first} ${last}`.trim();

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  // Podium order: [1] center, [0] left, [2] right
  const podiumOrder = [top3[1], top3[0], top3[2]];
  const podiumRanks = [2, 1, 3];
  const podiumHeights = [100, 120, 90];

  const avatarColors = [
    '#4CAF50', '#2196F3', '#9C27B0', '#FF9800',
    '#F44336', '#00BCD4', '#795548', '#607D8B',
  ];
  const getColor = (idx: number) => avatarColors[idx % avatarColors.length];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>

        {/* HEADER */}
        <View style={styles.header}>
          <Pressable onPress={onClose} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={darkMode ? '#fff' : '#000'} />
          </Pressable>
          <Text style={styles.headerTitle}>Leaderboard</Text>
          <View style={styles.creditsPill}>
            <SuburnIcon size={16} />
            <Text style={styles.creditsText}>{userCredits.toLocaleString()}</Text>
          </View>
        </View>

        {/* PERIOD TABS */}
        <View style={styles.tabRow}>
          {(['Day', 'Week', 'Month', 'Year'] as TimePeriod[]).map((p) => (
            <Pressable
              key={p}
              style={[styles.tab, activePeriod === p && styles.tabActive]}
              onPress={() => setActivePeriod(p)}
            >
              <Text style={[styles.tabText, activePeriod === p && styles.tabTextActive]}>{p}</Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={darkMode ? '#D7F266' : '#000'} />
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>

            {/* TOP 3 PODIUM */}
            {top3.length >= 1 && (
              <View style={styles.podiumCard}>
                <View style={styles.podiumRow}>
                  {podiumOrder.map((entry, i) => {
                    if (!entry) return <View key={i} style={{ flex: 1 }} />;
                    const rank = podiumRanks[i];
                    const isCenter = rank === 1;
                    const entryIndex = entries.findIndex((e) => e.id === entry.id);
                    return (
                      <View key={entry.id} style={[styles.podiumItem, isCenter && styles.podiumCenter]}>
                        <Text style={styles.podiumName} numberOfLines={1}>{entry.first_name}</Text>

                        {/* Avatar ring */}
                        <View style={[styles.podiumAvatarRing, isCenter && styles.podiumAvatarRingLarge]}>
                          <View style={[
                            styles.podiumAvatar,
                            isCenter && styles.podiumAvatarLarge,
                            { backgroundColor: getColor(entryIndex) }
                          ]}>
                            <Text style={[styles.podiumAvatarText, isCenter && styles.podiumAvatarTextLarge]}>
                              {getInitials(entry.first_name, entry.last_name)}
                            </Text>
                          </View>
                          {/* Rank badge */}
                          <View style={[styles.rankBadge, isCenter && styles.rankBadgeGold]}>
                            <Text style={styles.rankBadgeText}>{rank}</Text>
                          </View>
                        </View>

                        {/* Credits */}
                        <View style={styles.podiumCreditsRow}>
                          <SuburnIcon size={14} />
                          <Text style={styles.podiumCredits}>{entry.credits.toLocaleString()}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* HELPERS LIST */}
            <View style={styles.listSection}>
              <View style={styles.listHeader}>
                <Text style={styles.listTitle}>Helpers around you</Text>
                <Pressable>
                  <Text style={styles.viewAll}>View All</Text>
                </Pressable>
              </View>

              {rest.map((entry, i) => {
                const rank = i + 4;
                const isCurrentUser = entry.id === currentUserId;
                const colorIdx = entries.findIndex((e) => e.id === entry.id);
                return (
                  <View
                    key={entry.id}
                    style={[styles.listRow, isCurrentUser && styles.listRowHighlight]}
                  >
                    <Text style={styles.listRank}>{rank}</Text>
                    <View style={[styles.listAvatar, { backgroundColor: getColor(colorIdx) }]}>
                      <Text style={styles.listAvatarText}>
                        {getInitials(entry.first_name, entry.last_name)}
                      </Text>
                    </View>
                    <View style={styles.listInfo}>
                      <Text style={styles.listName}>
                        {getFullName(entry.first_name, entry.last_name)}
                        {isCurrentUser ? ' (You)' : ''}
                      </Text>
                      <Text style={styles.listSub}>Verified Student</Text>
                    </View>
                    <View style={styles.listCreditsRow}>
                      <SuburnIcon size={14} />
                      <Text style={styles.listCredits}>{entry.credits.toLocaleString()}</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const getStyles = (dark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: dark ? '#0A0A0A' : '#fff' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: dark ? '#fff' : '#000' },
  creditsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: dark ? '#1C1C1C' : '#F5F5F5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  creditsText: { fontSize: 15, fontWeight: '700', color: dark ? '#fff' : '#000' },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: dark ? '#1A1A1A' : '#F0F0F0',
    borderRadius: 12,
    padding: 4,
  },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: '#D7F266' },
  tabText: { fontSize: 14, fontWeight: '500', color: dark ? '#555' : '#666' },
  tabTextActive: { fontWeight: '700', color: '#000' },

  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 80 },

  // Podium
  podiumCard: {
    backgroundColor: dark ? '#141414' : '#F0F9D4',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 8,
    borderWidth: dark ? 1 : 0,
    borderColor: dark ? '#222' : 'transparent',
  },
  podiumRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around' },
  podiumItem: { flex: 1, alignItems: 'center', gap: 6 },
  podiumCenter: { marginBottom: 0, transform: [{ translateY: -16 }] },
  podiumName: { fontSize: 12, fontWeight: '600', color: dark ? '#ccc' : '#333', textAlign: 'center' },

  podiumAvatarRing: {
    width: 72, height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: dark ? '#8BC34A' : '#A8D840',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  podiumAvatarRingLarge: { width: 88, height: 88, borderRadius: 44 },
  podiumAvatar: {
    width: 62, height: 62,
    borderRadius: 31,
    justifyContent: 'center',
    alignItems: 'center',
  },
  podiumAvatarLarge: { width: 76, height: 76, borderRadius: 38 },
  podiumAvatarText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  podiumAvatarTextLarge: { fontSize: 26 },

  rankBadge: {
    position: 'absolute',
    bottom: -8,
    backgroundColor: dark ? '#444' : '#999',
    width: 22, height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: dark ? '#0A0A0A' : '#fff',
  },
  rankBadgeGold: { backgroundColor: '#D4A017' },
  rankBadgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },

  podiumCreditsRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 4 },
  podiumCredits: { fontSize: 13, fontWeight: '700', color: dark ? '#e0e0e0' : '#222' },

  // List
  listSection: { marginHorizontal: 16 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  listTitle: { fontSize: 17, fontWeight: '700', color: dark ? '#fff' : '#000' },
  viewAll: { fontSize: 13, color: dark ? '#555' : '#666' },

  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: dark ? '#141414' : '#fff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: dark ? '#222' : '#F0F0F0',
    gap: 10,
  },
  listRowHighlight: {
    backgroundColor: dark ? '#1A2800' : '#F6FFDE',
    borderColor: dark ? '#4A7A00' : '#C8EC70',
  },
  listRank: { width: 22, fontSize: 14, fontWeight: '700', color: dark ? '#666' : '#555', textAlign: 'center' },
  listAvatar: {
    width: 44, height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listAvatarText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  listInfo: { flex: 1 },
  listName: { fontSize: 14, fontWeight: '700', color: dark ? '#fff' : '#111' },
  listSub: { fontSize: 12, color: dark ? '#555' : '#888', marginTop: 1 },
  listCreditsRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  listCredits: { fontSize: 14, fontWeight: '700', color: dark ? '#e0e0e0' : '#222' },
});
