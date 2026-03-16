import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { ScanLine } from 'lucide-react-native';

function LaunchScreen() {
  return (
    <View style={styles.launch}>
      <StatusBar style="light" />
      <View style={styles.logoWrapper}>
        <ScanLine size={52} color="#ffffff" />
      </View>
      <Text style={styles.appName}>Card Scanner</Text>
      <Text style={styles.tagline}>Scan, save & manage business cards</Text>
      <ActivityIndicator color="#93c5fd" size="small" style={styles.loader} />
      <Text style={styles.credit}>🇮🇳 Handcrafted by IT Atmoz</Text>
    </View>
  );
}

export default function RootLayout() {
  useFrameworkReady();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Short delay for splash screen, no auth needed
    const timer = setTimeout(() => setReady(true), 1000);
    return () => clearTimeout(timer);
  }, []);

  if (!ready) return <LaunchScreen />;

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="dark" />
    </>
  );
}

const styles = StyleSheet.create({
  launch: {
    flex: 1,
    backgroundColor: '#1d4ed8',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  logoWrapper: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  appName: { fontSize: 32, fontWeight: '800', color: '#ffffff', letterSpacing: 0.5 },
  tagline: { fontSize: 15, color: '#bfdbfe', textAlign: 'center', paddingHorizontal: 32 },
  loader: { marginTop: 24 },
  credit: { position: 'absolute', bottom: 40, fontSize: 13, color: 'rgba(255,255,255,0.6)' },
});
