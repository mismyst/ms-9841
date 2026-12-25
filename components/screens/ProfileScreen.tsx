import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { supabase } from '../../lib/supabase';
import SuburnIcon from '../SuburnIcon';
interface Profile {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  college: string;
  credits: number;
  average_rating: number;
  total_ratings: number;
}

export default function ProfileScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [tasksDone, setTasksDone] = useState(0);
  const [leaderboardRank, setLeaderboardRank] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCollege, setEditCollege] = useState('');
  const [saving, setSaving] = useState(false);

  // Settings
  const [notificationsPaused, setNotificationsPaused] = useState(false);
  const { darkMode, setDarkMode } = useTheme();
  const styles = getStyles(darkMode);

  useEffect(() => {
    getUser();
  }, []);

  useEffect(() => {
    if (userId) fetchAllData();
  }, [userId]);

  const getUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    setUserId(user?.id || null);
  };

  const fetchAllData = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('first_name,last_name,email,phone,college,credits,average_rating,total_ratings')
        .eq('id', userId)
        .single();

      if (profileData) setProfile(profileData);

      // Fetch tasks completed as helper
      const { count: helperCount } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('applicant_id', userId)
        .eq('status', 'completed');

      setTasksDone(helperCount || 0);

      // Leaderboard rank: count profiles with more credits
      const { count: aboveCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gt('credits', profileData?.credits ?? 0);

      setLeaderboardRank((aboveCount ?? 0) + 1);
    } catch (e) {
      console.error('Error fetching profile data:', e);
    } finally {
      setLoading(false);
    }
  };

  const openEdit = () => {
    if (!profile) return;
    setEditFirstName(profile.first_name || '');
    setEditLastName(profile.last_name || '');
    setEditPhone(profile.phone || '');
    setEditEmail(profile.email || '');
    setEditCollege(profile.college || '');
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          first_name: editFirstName.trim(),
          last_name: editLastName.trim(),
          phone: editPhone.trim(),
          college: editCollege.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);

      if (error) throw error;

      // Refresh profile
      await fetchAllData();
      setIsEditing(false);
    } catch (e: any) {
      Alert.alert('Save failed', e.message || 'Could not save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await supabase.auth.signOut();
          },
        },
      ]
    );
  };

  const getInitials = () => {
    if (!profile) return '?';
    return `${profile.first_name?.[0] ?? ''}${profile.last_name?.[0] ?? ''}`.toUpperCase();
  };

  // ─── EDIT VIEW ────────────────────────────────────────────────────────────
  if (isEditing) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={styles.editHeader}>
              <Pressable onPress={() => setIsEditing(false)} style={styles.backBtn}>
                <Ionicons name="arrow-back" size={24} color="#000" />
              </Pressable>
              <Text style={styles.editHeaderTitle}>Edit Profile</Text>
              <View style={{ width: 40 }} />
            </View>

            {/* Avatar */}
            <View style={styles.editAvatarWrap}>
              <View style={styles.editAvatar}>
                <Text style={styles.editAvatarText}>{getInitials()}</Text>
              </View>
              <View style={styles.cameraIcon}>
                <Ionicons name="camera" size={16} color="#fff" />
              </View>
            </View>
            <Text style={styles.commingSoonText}>Coming Soon</Text>

            {/* Form */}
            <View style={styles.form}>
              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Full Name</Text>
                <View style={styles.nameInputs}>
                  <TextInput
                    style={[styles.fieldInput, { flex: 1, marginRight: 6 }]}
                    value={editFirstName}
                    onChangeText={setEditFirstName}
                    placeholder="First"
                    placeholderTextColor="#aaa"
                  />
                  <TextInput
                    style={[styles.fieldInput, { flex: 1 }]}
                    value={editLastName}
                    onChangeText={setEditLastName}
                    placeholder="Last"
                    placeholderTextColor="#aaa"
                  />
                </View>
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Phone Number</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={editPhone}
                  onChangeText={setEditPhone}
                  placeholder="+91 XXXXX XXXXX"
                  placeholderTextColor="#aaa"
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.fieldRow}>
                <Text style={styles.fieldLabel}>Email Address</Text>
                <TextInput
                  style={[styles.fieldInput, styles.fieldInputDisabled]}
                  value={editEmail}
                  editable={false}
                  placeholderTextColor="#aaa"
                />
              </View>

              <View style={[styles.fieldRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.fieldLabel}>College / Address</Text>
                <TextInput
                  style={styles.fieldInput}
                  value={editCollege}
                  onChangeText={setEditCollege}
                  placeholder="Your college or address"
                  placeholderTextColor="#aaa"
                />
              </View>
            </View>

            {/* Save Button */}
            <Pressable
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.saveBtnTxt}>Save Changes</Text>
              }
            </Pressable>

            {/* Delete Account */}
            <Pressable style={styles.deleteBtn} onPress={handleDeleteAccount}>
              <Text style={styles.deleteBtnTxt}>Delete Account</Text>
               <Ionicons name="trash-outline" size={18} color="#fff" />
            </Pressable>

            <View style={{ height: 40 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // ─── PROFILE VIEW ─────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={darkMode ? '#fff' : '#000'} />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>

          {/* HEADER */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>My Profile</Text>
            <Pressable style={styles.editBtn} onPress={openEdit}>
              <Ionicons name="pencil" size={16} color={'#000'} />
            </Pressable>
          </View>

          {/* PROFILE CARD */}
          <View style={styles.profileCard}>
            <View style={styles.topRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>
                  {profile?.first_name} {profile?.last_name}
                </Text>
                <Text style={styles.email}>{profile?.email}</Text>
              </View>
              <View style={styles.verified}>
                <Text style={styles.verifiedTxt}>VERIFIED</Text>
              </View>
            </View>

            {/* STATS */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{tasksDone}</Text>
                <Text style={styles.statLabel}>TASKS DONE</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>
                  {profile?.average_rating ? profile.average_rating.toFixed(1) : '0.0'}
                </Text>
                <Text style={styles.statLabel}>AVG. RATING</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>
                  {leaderboardRank !== null ? `#${leaderboardRank}` : '-'}
                </Text>
                <Text style={styles.statLabel}>LEADERBOARD</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>
                  {profile?.total_ratings ?? 0}
                </Text>
                <Text style={styles.statLabel}>RATINGS</Text>
              </View>
            </View>
          </View>

          {/* WALLET CARD */}
          <View style={styles.walletCard}>
            <View style={styles.walletTitleRow}>
              <SuburnIcon size={28} />
            </View>
            <Text style={styles.balanceLabel}>AVAILABLE BALANCE</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.balance}>
                {(profile?.credits ?? 0).toLocaleString()}
              </Text>
              <Text style={styles.balanceSubs}>  subs</Text>
            </View>
            <View style={styles.walletBtns}>
              <Pressable style={styles.withdraw}>
                <Text style={styles.withdrawTxt}>Withdraw  ⊙</Text>
              </Pressable>
              <Pressable style={styles.deposit}>
                <Text style={styles.depositTxt}>Deposit  ⊙</Text>
              </Pressable>
            </View>
          </View>

          {/* GENERAL SETTINGS */}
          <View style={styles.settingsCard}>
            <Text style={styles.settingsTitle}>General Settings (coming soon)</Text>

            <View style={styles.settingRow}>
              <Ionicons name="notifications-outline" size={20} color={darkMode ? '#fff' : '#000'} style={{ marginRight: 10 }} />
              <Text style={styles.settingLabel}>Pause Notification</Text>
              <Switch
                value={notificationsPaused}
                onValueChange={setNotificationsPaused}
                trackColor={{ true: '#4CAF50', false: '#ccc' }}
                thumbColor="#fff"
              />
            </View>

            <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
              <Ionicons name="moon-outline" size={20} color={darkMode ? '#fff' : '#000'} style={{ marginRight: 10 }} />
              <Text style={styles.settingLabel}>Turn on Dark Mode</Text>
              <Switch
                value={darkMode}
                onValueChange={setDarkMode}
                trackColor={{ true: '#4CAF50', false: '#ccc' }}
                thumbColor="#fff"
              />
            </View>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const getStyles = (dark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: dark ? '#000' : '#fff' },

  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // ── Profile View ──
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  headerTitle: { fontSize: 24, fontWeight: '700', color: dark ? '#fff' : '#000' },
  editBtn: { backgroundColor: '#D7F266', padding: 8, borderRadius: 20 },

  profileCard: { backgroundColor: '#D7F266', margin: 16, padding: 16, borderRadius: 20 },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: dark ? '#fff' : '#000', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarText: { color: dark ? '#000' : '#fff', fontSize: 22, fontWeight: 'bold' },
  name: { fontSize: 18, fontWeight: '700', color:'#000' },
  email: { fontSize: 12, color: '#333' },
  verified: { borderWidth: 1, borderColor: dark ? '#fff' : '#000', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  verifiedTxt: { fontSize: 10, color:'#000' },

  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statBox: { backgroundColor: '#E8F79A', flex: 1, margin: 3, padding: 10, borderRadius: 10, alignItems: 'center' },
  statNumber: { fontSize: 18, fontWeight: '700' },
  statLabel: { fontSize: 9, textAlign: 'center' },

  walletCard: { backgroundColor: dark ? '#000' : '#fff', marginHorizontal: 16, marginBottom: 16, padding: 16, borderRadius: 20, borderWidth: 1.5, borderColor: dark ? '#fff' : '#141414' },
  walletTitleRow: { flexDirection: 'row', alignItems: 'center' },
  walletTitle: { fontSize: 18, fontWeight: '700', color: dark ? '#fff' : '#000' },
  balanceLabel: { fontSize: 12, color: '#777', marginTop: 8, letterSpacing: 1 },
  balanceRow: { flexDirection: 'row', alignItems: 'flex-end', marginVertical: 4 },
  balance: { fontSize: 40, fontWeight: 'bold', color: dark ? '#fff' : '#000' },
  balanceSubs: { fontSize: 16, marginBottom: 6, color: '#555' },
  walletBtns: { flexDirection: 'row', marginTop: 16 },
  withdraw: { flex: 1, backgroundColor: dark ? '#fff' : '#000', padding: 14, borderRadius: 12, marginRight: 6, alignItems: 'center' },
  withdrawTxt: { color: dark ? '#000' : '#fff', fontWeight: '600' },
  deposit: { flex: 1, borderWidth: 1.5, borderColor: dark ? '#fff' : '#000', padding: 14, borderRadius: 12, marginLeft: 6, alignItems: 'center' },
  depositTxt: { fontWeight: '600', color: dark ? '#fff' : '#000' },

  settingsCard: { backgroundColor: dark ? '#000' : '#fff', marginHorizontal: 16, borderRadius: 20, paddingHorizontal: 16, paddingTop: 16 },
  settingsTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: dark ? '#fff' : '#000' },
  settingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  settingLabel: { flex: 1, fontSize: 15, color: dark ? '#fff' : '#000' },

  // ── Edit View ──
  editHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn: { padding: 4 },
  editHeaderTitle: { fontSize: 20, fontWeight: '700' },

  editAvatarWrap: { alignItems: 'center', marginVertical: 20, position: 'relative' },
  editAvatar: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#222', justifyContent: 'center', alignItems: 'center' },
  editAvatarText: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  cameraIcon: { position: 'absolute', bottom: 2, right: '37%', backgroundColor: '#555', borderRadius: 12, padding: 4 },

  form: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 16, overflow: 'hidden' },
  fieldRow: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  fieldLabel: { fontSize: 12, color: '#888', marginBottom: 4 },
  nameInputs: { flexDirection: 'row' },
  fieldInput: { fontSize: 15, color: '#000', paddingVertical: 2 },
  fieldInputDisabled: { color: '#999' },

  saveBtn: { backgroundColor: '#111', marginHorizontal: 16, marginTop: 24, padding: 16, borderRadius: 14, alignItems: 'center' },
  saveBtnTxt: { color: '#fff', fontSize: 16, fontWeight: '700' },

  deleteBtn: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  marginHorizontal: 16,
  marginTop: 12,
  padding: 16,
  borderRadius: 14,
  backgroundColor: '#DC143C', // crimson red
  gap: 8,
},

deleteBtnTxt: {
  fontSize: 15,
  fontWeight: '700', // bold
  color: '#fff', // white text
},

  commingSoonText: {
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
  },
});