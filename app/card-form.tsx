import { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, SafeAreaView, ScrollView,
  TextInput, TouchableOpacity, Image, Alert, ActivityIndicator,
} from 'react-native';
import { X, Save, User, Building2, Briefcase, Mail, Phone, Globe, MapPin, FileText } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ref as dbRef, get, push, update } from 'firebase/database';
import { database } from '@/lib/firebase';
import { uploadImageToCloudinary } from '@/lib/cloudinary';

export default function CardFormScreen() {
  const params = useLocalSearchParams();
  const cardId = params.id as string | undefined;
  const imageUri = params.imageUri as string | undefined;

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: (params.name as string) || '',
    company: (params.company as string) || '',
    position: (params.position as string) || '',
    email: (params.email as string) || '',
    phone: (params.phone as string) || '',
    website: (params.website as string) || '',
    address: (params.address as string) || '',
    notes: '',
    imageUrl: imageUri || '',
  });

  useEffect(() => {
    if (cardId) loadCard();
  }, [cardId]);

  const loadCard = async () => {
    try {
      const snapshot = await get(dbRef(database, `business_cards/${cardId}`));
      if (snapshot.exists()) {
        const data = snapshot.val();
        setFormData({
          name: data.name || '',
          company: data.company || '',
          position: data.position || '',
          email: data.email || '',
          phone: data.phone || '',
          website: data.website || '',
          address: data.address || '',
          notes: data.notes || '',
          imageUrl: data.imageUrl || '',
        });
      }
    } catch (error) {
      console.error('Error loading card:', error);
    }
  };

  const uploadImage = async (localUri: string): Promise<string> => {
    return uploadImageToCloudinary(localUri);
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Please enter a name');
      return;
    }
    try {
      setLoading(true);

      let imageUrl = formData.imageUrl;
      if (imageUrl && !imageUrl.startsWith('http')) {
        imageUrl = await uploadImage(imageUrl);
      }

      const cardData = { ...formData, imageUrl };

      if (cardId) {
        await update(dbRef(database, `business_cards/${cardId}`), {
          ...cardData,
          updatedAt: Date.now(),
        });
      } else {
        await push(dbRef(database, 'business_cards'), {
          ...cardData,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }

      router.back();
    } catch (error) {
      console.error('Error saving card:', error);
      Alert.alert('Error', 'Failed to save card. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const update_ = (field: string, value: string) =>
    setFormData((prev) => ({ ...prev, [field]: value }));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
          <X size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{cardId ? 'Edit Card' : 'Add Card'}</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading} style={styles.saveButton}>
          {loading ? <ActivityIndicator size="small" color="#2563eb" /> : <Save size={24} color="#2563eb" />}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {formData.imageUrl ? (
          <View style={styles.imageContainer}>
            <Image source={{ uri: formData.imageUrl }} style={styles.cardImage} />
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}><User size={20} color="#6b7280" /></View>
            <TextInput style={styles.input} placeholder="Full Name *" placeholderTextColor="#9ca3af" value={formData.name} onChangeText={(v) => update_('name', v)} />
          </View>
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}><Building2 size={20} color="#6b7280" /></View>
            <TextInput style={styles.input} placeholder="Company" placeholderTextColor="#9ca3af" value={formData.company} onChangeText={(v) => update_('company', v)} />
          </View>
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}><Briefcase size={20} color="#6b7280" /></View>
            <TextInput style={styles.input} placeholder="Position/Title" placeholderTextColor="#9ca3af" value={formData.position} onChangeText={(v) => update_('position', v)} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}><Mail size={20} color="#6b7280" /></View>
            <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#9ca3af" value={formData.email} onChangeText={(v) => update_('email', v)} keyboardType="email-address" autoCapitalize="none" />
          </View>
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}><Phone size={20} color="#6b7280" /></View>
            <TextInput style={styles.input} placeholder="Phone" placeholderTextColor="#9ca3af" value={formData.phone} onChangeText={(v) => update_('phone', v)} keyboardType="phone-pad" />
          </View>
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}><Globe size={20} color="#6b7280" /></View>
            <TextInput style={styles.input} placeholder="Website" placeholderTextColor="#9ca3af" value={formData.website} onChangeText={(v) => update_('website', v)} keyboardType="url" autoCapitalize="none" />
          </View>
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}><MapPin size={20} color="#6b7280" /></View>
            <TextInput style={styles.input} placeholder="Address" placeholderTextColor="#9ca3af" value={formData.address} onChangeText={(v) => update_('address', v)} multiline />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Additional Notes</Text>
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}><FileText size={20} color="#6b7280" /></View>
            <TextInput style={[styles.input, styles.textArea]} placeholder="Notes (optional)" placeholderTextColor="#9ca3af" value={formData.notes} onChangeText={(v) => update_('notes', v)} multiline numberOfLines={4} textAlignVertical="top" />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  closeButton: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#111827' },
  saveButton: { padding: 8 },
  content: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 32 },
  imageContainer: { marginBottom: 24, borderRadius: 12, overflow: 'hidden', backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e5e7eb' },
  cardImage: { width: '100%', height: 200, resizeMode: 'contain' },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 12 },
  inputGroup: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: '#ffffff', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', marginBottom: 12, paddingHorizontal: 16, paddingVertical: 12 },
  inputIcon: { marginRight: 12, marginTop: 2 },
  input: { flex: 1, fontSize: 16, color: '#111827' },
  textArea: { minHeight: 100 },
});
