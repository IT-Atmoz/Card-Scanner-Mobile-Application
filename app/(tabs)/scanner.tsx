import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { useState, useRef, useCallback, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, SafeAreaView,
  Linking, ActivityIndicator, Alert, Dimensions,
} from 'react-native';
import { Camera, Settings, QrCode, ScanLine } from 'lucide-react-native';
import { router, useFocusEffect } from 'expo-router';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { extractBusinessCard } from '@/lib/cardExtractor';
import { parseQRData } from '@/lib/vCardParser';

const FRAME_WIDTH = 320;
const FRAME_HEIGHT = 200;
const QR_FRAME = 260;
const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;
const AUTO_SCAN_INTERVAL = 4000; // ms between auto-capture attempts

type ScanMode = 'photo' | 'qr';

export default function ScannerScreen() {
  const [facing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<ScanMode>('photo');
  const [cameraActive, setCameraActive] = useState(false);

  // Photo auto-scan state
  const [autoScanning, setAutoScanning] = useState(false);
  const [cardDetected, setCardDetected] = useState(false);

  // QR scan state
  const [qrScanned, setQrScanned] = useState(false);
  const qrLock = useRef(false);

  // Refs to avoid stale closures in interval
  const cameraRef = useRef<CameraView>(null);
  const cameraLayoutRef = useRef({ width: SCREEN_WIDTH, height: SCREEN_HEIGHT });
  const autoScanLock = useRef(false);
  const autoScanIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const modeRef = useRef<ScanMode>('photo');
  const cameraActiveRef = useRef(false);

  // Keep refs in sync
  modeRef.current = mode;
  cameraActiveRef.current = cameraActive;

  // Turn camera on when screen is focused, off when leaving
  useFocusEffect(
    useCallback(() => {
      setCameraActive(true);
      qrLock.current = false;
      setQrScanned(false);
      return () => {
        setCameraActive(false);
        stopAutoScan();
      };
    }, [])
  );

  // Start/stop auto-scan interval based on mode and camera state
  useEffect(() => {
    if (mode === 'photo' && cameraActive) {
      startAutoScan();
    } else {
      stopAutoScan();
    }
    return () => stopAutoScan();
  }, [mode, cameraActive]);

  const startAutoScan = () => {
    stopAutoScan();
    // First attempt after a short delay to let camera warm up
    const timer = setTimeout(() => {
      autoCapture();
      autoScanIntervalRef.current = setInterval(autoCapture, AUTO_SCAN_INTERVAL);
    }, 1500);
    // Store timer so we can clear it
    autoScanIntervalRef.current = timer as any;
  };

  const stopAutoScan = () => {
    if (autoScanIntervalRef.current) {
      clearInterval(autoScanIntervalRef.current);
      clearTimeout(autoScanIntervalRef.current as any);
      autoScanIntervalRef.current = null;
    }
    autoScanLock.current = false;
    setAutoScanning(false);
    setCardDetected(false);
  };

  const autoCapture = async () => {
    if (autoScanLock.current || !cameraRef.current) return;
    if (!cameraActiveRef.current || modeRef.current !== 'photo') return;

    autoScanLock.current = true;
    setAutoScanning(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (!photo) return;

      // Crop to scan frame
      const layout = cameraLayoutRef.current;
      const scaleX = photo.width / layout.width;
      const scaleY = photo.height / layout.height;
      const frameLeft = (layout.width - FRAME_WIDTH) / 2;
      const frameTop = (layout.height - FRAME_HEIGHT) / 2;
      let uri = photo.uri;
      try {
        const cropped = await manipulateAsync(
          photo.uri,
          [{ crop: {
            originX: Math.round(frameLeft * scaleX),
            originY: Math.round(frameTop * scaleY),
            width: Math.round(FRAME_WIDTH * scaleX),
            height: Math.round(FRAME_HEIGHT * scaleY),
          }}],
          { compress: 0.8, format: SaveFormat.JPEG }
        );
        uri = cropped.uri;
      } catch {}

      const extracted = await extractBusinessCard(uri);

      if (extracted.name || extracted.email || extracted.phone) {
        // Card detected — show green feedback then navigate
        stopAutoScan();
        setCardDetected(true);
        setTimeout(() => {
          router.push({ pathname: '/card-form', params: { imageUri: uri, ...extracted } });
          setCardDetected(false);
        }, 600);
        return;
      }
    } catch {
      // No card in frame — silently continue
    } finally {
      setAutoScanning(false);
      autoScanLock.current = false;
    }
  };

  // ── QR mode: parse scanned QR ──
  const handleQRScanned = ({ data }: { data: string }) => {
    if (qrLock.current || !data) return;
    qrLock.current = true;
    setQrScanned(true);

    try {
      const extracted = parseQRData(data);
      if (!extracted.name && !extracted.email && !extracted.phone) {
        Alert.alert(
          'No Contact Data',
          'This QR code does not contain contact information.',
          [{ text: 'OK', onPress: () => { qrLock.current = false; setQrScanned(false); } }]
        );
        return;
      }
      router.push({ pathname: '/card-form', params: { ...extracted } });
    } catch {
      Alert.alert('Error', 'Could not read this QR code.', [
        { text: 'OK', onPress: () => { qrLock.current = false; setQrScanned(false); } },
      ]);
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.message}>Loading camera...</Text>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    const canAsk = permission.canAskAgain;
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Camera size={64} color="#2563eb" />
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            {canAsk
              ? 'We need access to your camera to scan business cards'
              : 'Camera access was denied. Please enable it in Settings.'}
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={canAsk ? requestPermission : () => Linking.openSettings()}>
            {canAsk ? (
              <Text style={styles.permissionButtonText}>Grant Permission</Text>
            ) : (
              <View style={styles.row}>
                <Settings size={18} color="#ffffff" />
                <Text style={styles.permissionButtonText}>Open Settings</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {mode === 'photo' ? 'Scan Business Card' : 'Scan QR Code'}
        </Text>
        <Text style={styles.headerSubtitle}>
          {mode === 'photo' ? 'Align the card inside the frame' : 'Point at a visiting card QR code'}
        </Text>
      </View>

      {/* Mode toggle */}
      <View style={styles.modeToggle}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'photo' && styles.modeBtnActive]}
          onPress={() => setMode('photo')}>
          <ScanLine size={16} color={mode === 'photo' ? '#ffffff' : '#9ca3af'} />
          <Text style={[styles.modeBtnText, mode === 'photo' && styles.modeBtnTextActive]}>
            Card Photo
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'qr' && styles.modeBtnActive]}
          onPress={() => { setMode('qr'); qrLock.current = false; setQrScanned(false); }}>
          <QrCode size={16} color={mode === 'qr' ? '#ffffff' : '#9ca3af'} />
          <Text style={[styles.modeBtnText, mode === 'qr' && styles.modeBtnTextActive]}>
            QR Code
          </Text>
        </TouchableOpacity>
      </View>

      {/* Camera */}
      <View
        style={styles.cameraContainer}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          cameraLayoutRef.current = { width, height };
        }}>
        {cameraActive ? (
          <CameraView
            style={styles.camera}
            facing={facing}
            ref={cameraRef}
            onBarcodeScanned={mode === 'qr' ? handleQRScanned : undefined}
            barcodeScannerSettings={mode === 'qr' ? { barcodeTypes: ['qr'] } : undefined}>

            {mode === 'photo' ? (
              <View style={styles.overlay}>
                <View style={styles.dimTop} />
                <View style={styles.dimRow}>
                  <View style={styles.dimSide} />
                  <View style={styles.scanFrame}>
                    <View style={[styles.corner, styles.cornerTL, cardDetected && styles.cornerSuccess]} />
                    <View style={[styles.corner, styles.cornerTR, cardDetected && styles.cornerSuccess]} />
                    <View style={[styles.corner, styles.cornerBL, cardDetected && styles.cornerSuccess]} />
                    <View style={[styles.corner, styles.cornerBR, cardDetected && styles.cornerSuccess]} />
                    {cardDetected && (
                      <View style={styles.detectedBadge}>
                        <Text style={styles.detectedText}>Card Detected!</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.dimSide} />
                </View>
                <View style={styles.dimBottom} />
              </View>
            ) : (
              <View style={styles.overlay}>
                <View style={styles.dimTop} />
                <View style={[styles.dimRow, { height: QR_FRAME }]}>
                  <View style={styles.dimSide} />
                  <View style={[styles.qrFrame, qrScanned && styles.qrFrameSuccess]}>
                    <View style={[styles.corner, styles.cornerTL, qrScanned && styles.cornerSuccess]} />
                    <View style={[styles.corner, styles.cornerTR, qrScanned && styles.cornerSuccess]} />
                    <View style={[styles.corner, styles.cornerBL, qrScanned && styles.cornerSuccess]} />
                    <View style={[styles.corner, styles.cornerBR, qrScanned && styles.cornerSuccess]} />
                    {qrScanned && (
                      <View style={styles.detectedBadge}>
                        <Text style={styles.detectedText}>Reading...</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.dimSide} />
                </View>
                <View style={styles.dimBottom} />
              </View>
            )}
          </CameraView>
        ) : null}
      </View>

      {/* Bottom hint bar — same style for both modes */}
      <View style={styles.hintBar}>
        {mode === 'photo' ? (
          <>
            <ScanLine size={18} color={autoScanning ? '#2563eb' : '#9ca3af'} />
            {autoScanning ? (
              <ActivityIndicator size="small" color="#2563eb" style={{ marginLeft: 4 }} />
            ) : null}
            <Text style={[styles.hintText, autoScanning && styles.hintTextActive]}>
              {autoScanning ? 'Scanning for business card...' : 'Auto-detects business card in frame'}
            </Text>
          </>
        ) : (
          <>
            <QrCode size={18} color="#9ca3af" />
            <Text style={styles.hintText}>Auto-detects when a QR code is in frame</Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: '#ffffff' },
  permissionTitle: { fontSize: 24, fontWeight: '700', color: '#111827', marginTop: 24, marginBottom: 8, textAlign: 'center' },
  permissionText: { fontSize: 16, color: '#6b7280', textAlign: 'center', marginBottom: 32 },
  permissionButton: { backgroundColor: '#2563eb', paddingHorizontal: 32, paddingVertical: 16, borderRadius: 12 },
  permissionButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  message: { fontSize: 16, color: '#ffffff', textAlign: 'center' },

  header: { padding: 16, backgroundColor: '#000000' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#ffffff', marginBottom: 2 },
  headerSubtitle: { fontSize: 13, color: '#9ca3af' },

  modeToggle: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, backgroundColor: '#1f2937', borderRadius: 12, padding: 4 },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 10, gap: 6 },
  modeBtnActive: { backgroundColor: '#2563eb' },
  modeBtnText: { fontSize: 14, fontWeight: '600', color: '#9ca3af' },
  modeBtnTextActive: { color: '#ffffff' },

  cameraContainer: { flex: 1, overflow: 'hidden' },
  camera: { flex: 1 },

  overlay: { flex: 1 },
  dimTop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  dimRow: { flexDirection: 'row', height: FRAME_HEIGHT },
  dimSide: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  dimBottom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },

  scanFrame: { width: FRAME_WIDTH, height: FRAME_HEIGHT, backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center' },
  qrFrame: { width: QR_FRAME, height: QR_FRAME, backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center' },
  qrFrameSuccess: {},

  corner: { position: 'absolute', width: 24, height: 24, borderColor: '#2563eb', borderWidth: 3 },
  cornerSuccess: { borderColor: '#22c55e' },
  cornerTL: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  cornerTR: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  cornerBL: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  cornerBR: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },

  detectedBadge: { backgroundColor: '#22c55e', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  detectedText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },

  hintBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 24, backgroundColor: '#000000' },
  hintText: { fontSize: 13, color: '#9ca3af' },
  hintTextActive: { color: '#2563eb' },
});
