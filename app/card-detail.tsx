import { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Linking,
} from 'react-native';
import { X, CreditCard as Edit, Trash2, Mail, Phone, Globe, MapPin, Building2, Briefcase, FileText } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase, BusinessCard } from '@/lib/supabase';

export default function CardDetailScreen() {
  const params = useLocalSearchParams();
  const cardId = params.id as string;

  const [card, setCard] = useState<BusinessCard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCard();
  }, [cardId]);

  const loadCard = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('business_cards')
        .select('*')
        .eq('id', cardId)
        .maybeSingle();

      if (error) throw error;
      setCard(data);
    } catch (error) {
      console.error('Error loading card:', error);
      Alert.alert('Error', 'Failed to load card');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Card',
      'Are you sure you want to delete this business card?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('business_cards')
                .delete()
                .eq('id', cardId);

              if (error) throw error;
              router.back();
            } catch (error) {
              console.error('Error deleting card:', error);
              Alert.alert('Error', 'Failed to delete card');
            }
          },
        },
      ]
    );
  };

  const handleEmail = () => {
    if (card?.email) {
      Linking.openURL(`mailto:${card.email}`);
    }
  };

  const handlePhone = () => {
    if (card?.phone) {
      Linking.openURL(`tel:${card.phone}`);
    }
  };

  const handleWebsite = () => {
    if (card?.website) {
      const url = card.website.startsWith('http')
        ? card.website
        : `https://${card.website}`;
      Linking.openURL(url);
    }
  };

  if (loading || !card) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <X size={24} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() =>
              router.push({ pathname: '/card-form', params: { id: cardId } })
            }
            style={styles.iconButton}>
            <Edit size={22} color="#2563eb" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDelete} style={styles.iconButton}>
            <Trash2 size={22} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}>
        {card.image_url && (
          <View style={styles.imageContainer}>
            <Image source={{ uri: card.image_url }} style={styles.cardImage} />
          </View>
        )}

        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {card.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.name}>{card.name}</Text>
          {card.position && (
            <View style={styles.badge}>
              <Briefcase size={14} color="#6b7280" />
              <Text style={styles.badgeText}>{card.position}</Text>
            </View>
          )}
          {card.company && (
            <View style={styles.badge}>
              <Building2 size={14} color="#6b7280" />
              <Text style={styles.badgeText}>{card.company}</Text>
            </View>
          )}
        </View>

        {(card.email || card.phone || card.website) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact Information</Text>

            {card.email && (
              <TouchableOpacity
                style={styles.contactItem}
                onPress={handleEmail}>
                <View style={styles.contactIcon}>
                  <Mail size={20} color="#2563eb" />
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactLabel}>Email</Text>
                  <Text style={styles.contactValue}>{card.email}</Text>
                </View>
              </TouchableOpacity>
            )}

            {card.phone && (
              <TouchableOpacity
                style={styles.contactItem}
                onPress={handlePhone}>
                <View style={styles.contactIcon}>
                  <Phone size={20} color="#2563eb" />
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactLabel}>Phone</Text>
                  <Text style={styles.contactValue}>{card.phone}</Text>
                </View>
              </TouchableOpacity>
            )}

            {card.website && (
              <TouchableOpacity
                style={styles.contactItem}
                onPress={handleWebsite}>
                <View style={styles.contactIcon}>
                  <Globe size={20} color="#2563eb" />
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactLabel}>Website</Text>
                  <Text style={styles.contactValue}>{card.website}</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        )}

        {card.address && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Address</Text>
            <View style={styles.infoCard}>
              <MapPin size={20} color="#6b7280" />
              <Text style={styles.infoText}>{card.address}</Text>
            </View>
          </View>
        )}

        {card.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <View style={styles.infoCard}>
              <FileText size={20} color="#6b7280" />
              <Text style={styles.infoText}>{card.notes}</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 32,
  },
  imageContainer: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  cardImage: {
    width: '100%',
    height: 240,
    resizeMode: 'contain',
  },
  profileSection: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#ffffff',
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  badgeText: {
    fontSize: 14,
    color: '#6b7280',
  },
  section: {
    padding: 16,
    backgroundColor: '#ffffff',
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  contactValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  infoCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
});
