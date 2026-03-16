import { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, ScrollView,
  TouchableOpacity, TextInput, Alert, Modal, ActivityIndicator,
} from 'react-native';
import {
  User, Mail, Phone, Globe, MapPin, Briefcase,
  Building2, Edit3, QrCode, X, Save, CreditCard,
} from 'lucide-react-native';
import { ref, onValue, set, get } from 'firebase/database';
import { database } from '@/lib/firebase';
import QRCode from 'react-native-qrcode-svg';

type MyProfile = {
  name: string;
  company: string;
  position: string;
  email: string;
  phone: string;
  website: string;
  address: string;
};

const EMPTY_PROFILE: MyProfile = {
  name: '', company: '', position: '',
  email: '', phone: '', website: '', address: '',
};

// Build vCard string — iOS/Android will offer to save as contact when scanned
function toVCard(p: MyProfile): string {
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${p.name}`,
    p.company ? `ORG:${p.company}` : '',
    p.position ? `TITLE:${p.position}` : '',
    p.phone ? `TEL:${p.phone}` : '',
    p.email ? `EMAIL:${p.email}` : '',
    p.website ? `URL:${p.website}` : '',
    p.address ? `ADR:;;${p.address}` : '',
    'END:VCARD',
  ].filter(Boolean).join('\n');
}

export default function ProfileScreen() {
  const [cardCount, setCardCount] = useState(0);
  const [profile, setProfile] = useState<MyProfile>(EMPTY_PROFILE);
  const [editData, setEditData] = useState<MyProfile>(EMPTY_PROFILE);
  const [showEdit, setShowEdit] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load card count
    const countRef = ref(database, 'business_cards');
    const unsubCount = onValue(countRef, (snap) => {
      setCardCount(snap.val() ? Object.keys(snap.val()).length : 0);
    });

    // Load my profile
    get(ref(database, 'my_profile')).then((snap) => {
      if (snap.exists()) setProfile(snap.val());
      setLoading(false);
    });

    return () => unsubCount();
  }, []);

  const openEdit = () => {
    setEditData({ ...profile });
    setShowEdit(true);
  };

  const saveProfile = async () => {
    if (!editData.name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }
    try {
      setSaving(true);
      await set(ref(database, 'my_profile'), editData);
      setProfile(editData);
      setShowEdit(false);
    } catch (e) {
      Alert.alert('Error', 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const upd = (field: keyof MyProfile, val: string) =>
    setEditData((prev) => ({ ...prev, [field]: val }));

  const vcard = toVCard(profile);
  const hasProfile = !!profile.name;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity onPress={openEdit} style={styles.editBtn}>
          <Edit3 size={20} color="#2563eb" />
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color="#2563eb" /></View>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* My Card */}
          <View style={styles.myCard}>
            <View style={styles.avatarCircle}>
              <User size={36} color="#ffffff" />
            </View>
            {hasProfile ? (
              <>
                <Text style={styles.myName}>{profile.name}</Text>
                {profile.position ? <Text style={styles.myPosition}>{profile.position}</Text> : null}
                {profile.company ? (
                  <View style={styles.row}><Building2 size={13} color="#6b7280" /><Text style={styles.myMeta}>{profile.company}</Text></View>
                ) : null}
                {profile.email ? (
                  <View style={styles.row}><Mail size={13} color="#6b7280" /><Text style={styles.myMeta}>{profile.email}</Text></View>
                ) : null}
                {profile.phone ? (
                  <View style={styles.row}><Phone size={13} color="#6b7280" /><Text style={styles.myMeta}>{profile.phone}</Text></View>
                ) : null}

                {/* QR Code Button */}
                <TouchableOpacity style={styles.qrButton} onPress={() => setShowQR(true)}>
                  <QrCode size={18} color="#ffffff" />
                  <Text style={styles.qrButtonText}>Show My QR Code</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.myName}>Your Name</Text>
                <Text style={styles.noProfileText}>Tap the edit icon to set up your profile</Text>
                <TouchableOpacity style={styles.qrButton} onPress={openEdit}>
                  <Edit3 size={18} color="#ffffff" />
                  <Text style={styles.qrButtonText}>Set Up My Card</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          {/* Stats */}
          <View style={styles.statsCard}>
            <CreditCard size={28} color="#2563eb" />
            <Text style={styles.statValue}>{cardCount}</Text>
            <Text style={styles.statLabel}>{cardCount === 1 ? 'Card' : 'Cards'} Saved</Text>
          </View>

        </ScrollView>
      )}

      {/* Edit Profile Modal */}
      <Modal visible={showEdit} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowEdit(false)}>
              <X size={24} color="#111827" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>My Card</Text>
            <TouchableOpacity onPress={saveProfile} disabled={saving}>
              {saving ? <ActivityIndicator size="small" color="#2563eb" /> : <Save size={24} color="#2563eb" />}
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
            {([
              { field: 'name', placeholder: 'Full Name *', icon: <User size={18} color="#6b7280" /> },
              { field: 'company', placeholder: 'Company', icon: <Building2 size={18} color="#6b7280" /> },
              { field: 'position', placeholder: 'Position / Title', icon: <Briefcase size={18} color="#6b7280" /> },
              { field: 'email', placeholder: 'Email', icon: <Mail size={18} color="#6b7280" />, keyboard: 'email-address' },
              { field: 'phone', placeholder: 'Phone', icon: <Phone size={18} color="#6b7280" />, keyboard: 'phone-pad' },
              { field: 'website', placeholder: 'Website', icon: <Globe size={18} color="#6b7280" />, keyboard: 'url' },
              { field: 'address', placeholder: 'Address', icon: <MapPin size={18} color="#6b7280" /> },
            ] as any[]).map(({ field, placeholder, icon, keyboard }) => (
              <View key={field} style={styles.inputRow}>
                {icon}
                <TextInput
                  style={styles.input}
                  placeholder={placeholder}
                  placeholderTextColor="#9ca3af"
                  value={editData[field as keyof MyProfile]}
                  onChangeText={(v) => upd(field as keyof MyProfile, v)}
                  keyboardType={keyboard || 'default'}
                  autoCapitalize={keyboard ? 'none' : 'words'}
                />
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* QR Code Modal */}
      <Modal visible={showQR} animationType="fade" transparent>
        <View style={styles.qrOverlay}>
          <View style={styles.qrCard}>
            <TouchableOpacity style={styles.qrClose} onPress={() => setShowQR(false)}>
              <X size={22} color="#6b7280" />
            </TouchableOpacity>
            <Text style={styles.qrTitle}>Scan to Save My Contact</Text>
            <Text style={styles.qrName}>{profile.name}</Text>
            {profile.position ? <Text style={styles.qrSub}>{profile.position}{profile.company ? ` · ${profile.company}` : ''}</Text> : null}

            <View style={styles.qrBox}>
              <QRCode
                value={vcard}
                size={220}
                color="#111827"
                backgroundColor="#ffffff"
              />
            </View>

            <Text style={styles.qrHint}>Point a phone camera at this QR code</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 24, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  headerTitle: { fontSize: 28, fontWeight: '700', color: '#111827' },
  editBtn: { padding: 6 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, gap: 16, paddingBottom: 40 },

  myCard: { backgroundColor: '#ffffff', borderRadius: 20, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', gap: 6 },
  avatarCircle: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  myName: { fontSize: 22, fontWeight: '700', color: '#111827' },
  myPosition: { fontSize: 14, color: '#6b7280' },
  myMeta: { fontSize: 13, color: '#6b7280', marginLeft: 4 },
  noProfileText: { fontSize: 14, color: '#9ca3af', textAlign: 'center', marginTop: 4 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  qrButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2563eb', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, gap: 8, marginTop: 12 },
  qrButtonText: { color: '#ffffff', fontSize: 15, fontWeight: '600' },

  statsCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', gap: 4 },
  statValue: { fontSize: 32, fontWeight: '700', color: '#111827', marginTop: 8 },
  statLabel: { fontSize: 14, color: '#6b7280' },

  // Edit modal
  modal: { flex: 1, backgroundColor: '#f9fafb' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#111827' },
  modalContent: { padding: 16, gap: 12, paddingBottom: 40 },
  inputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', paddingHorizontal: 14, paddingVertical: 14, gap: 12 },
  input: { flex: 1, fontSize: 16, color: '#111827' },

  // QR modal
  qrOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center' },
  qrCard: { backgroundColor: '#ffffff', borderRadius: 24, padding: 28, alignItems: 'center', width: 320, gap: 6 },
  qrClose: { position: 'absolute', top: 16, right: 16 },
  qrTitle: { fontSize: 16, fontWeight: '600', color: '#6b7280', marginBottom: 4 },
  qrName: { fontSize: 22, fontWeight: '700', color: '#111827' },
  qrSub: { fontSize: 13, color: '#6b7280' },
  qrBox: { padding: 16, backgroundColor: '#ffffff', borderRadius: 16, marginVertical: 12, borderWidth: 1, borderColor: '#e5e7eb' },
  qrHint: { fontSize: 13, color: '#9ca3af', textAlign: 'center', marginTop: 4 },
});
