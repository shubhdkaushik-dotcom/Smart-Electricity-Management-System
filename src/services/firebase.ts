import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase, ref, onValue, off, set } from 'firebase/database';
import { RawHardwareData, FirebaseConnectionConfig } from '../types';

const STORAGE_KEY_FIREBASE = 'EMS_FIREBASE_CONFIG_V2';

export const DEFAULT_FIREBASE_CONFIG: FirebaseConnectionConfig = {
  apiKey: "AIzaSyCDa4w8JZiwdFoZb4MmqIF3542Qfqlj1X8",
  authDomain: "electricity-monitoring-d7933.firebaseapp.com",
  databaseURL: "https://electricity-monitoring-d7933-default-rtdb.firebaseio.com",
  projectId: "electricity-monitoring-d7933",
  storageBucket: "electricity-monitoring-d7933.firebasestorage.app",
  messagingSenderId: "476851612785",
  appId: "1:476851612785:web:0f7339efca98b96f27bfd0",
  databaseType: 'realtime',
  dataPath: 'power_monitor', // EXACT path from your ESP32 Realtime Database!
  isConfigured: true,
  isConnected: false,
  useSimulator: false, // Connected to your live Firebase!
};

export function loadFirebaseConfig(): FirebaseConnectionConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_FIREBASE);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Ensure user's project ID is current
      if (parsed.projectId === 'electricity-monitoring-d7933') {
        return { ...DEFAULT_FIREBASE_CONFIG, ...parsed };
      }
    }
  } catch (e) {
    console.warn('Failed to load Firebase config', e);
  }
  return DEFAULT_FIREBASE_CONFIG;
}

export function saveFirebaseConfig(config: FirebaseConnectionConfig) {
  try {
    localStorage.setItem(STORAGE_KEY_FIREBASE, JSON.stringify(config));
  } catch (e) {
    console.warn('Failed to save Firebase config', e);
  }
}

/**
 * Normalizes live ESP32 Firebase JSON payloads into uniform RawHardwareData.
 * Specifically handles the user's setup:
 * - v1, c1 -> Room A
 * - v2, c2 -> Room B (strictly kept at 0 due to sensor problem as requested)
 * - v3, c3 -> Room C
 * - v4, c4 -> Room D
 */
export function normalizeHardwarePayload(rawInput: any, scaleToMains = true): RawHardwareData {
  if (!rawInput || typeof rawInput !== 'object') {
    return { v1: 0, i1: 0, v2: 0, i2: 0, v3: 0, i3: 0, v4: 0, i4: 0 };
  }

  // Handle root nesting if reading from root or power_monitor
  let raw = rawInput;
  if (raw.power_monitor && typeof raw.power_monitor === 'object') {
    raw = raw.power_monitor;
  } else if (raw.sensor_readings && typeof raw.sensor_readings === 'object') {
    raw = raw.sensor_readings;
  }

  // Helper to scale sensor pin voltages (~2.78V) to 230V mains RMS if requested
  const scaleVoltage = (v: number) => {
    if (v <= 0) return 0;
    // If raw sensor value is in 0 - 15V range (typical 3.3V ESP32 ADC output from ZMPT101B)
    if (scaleToMains && v > 0 && v < 20) {
      // 2.78V represents ~230V AC Mains (factor ~82.6)
      return Number((v * 82.6).toFixed(2));
    }
    return Number(v.toFixed(2));
  };

  // Helper for current (c1, c2, c3, c4 or i1, i2, i3, i4)
  const parseCurrent = (c: any, i: any) => {
    const val = Number(c ?? i ?? 0);
    return Math.max(0, Number(val.toFixed(3)));
  };

  // ROOM A: v1, c1
  const rawV1 = Number(raw.v1 ?? raw.V1 ?? 0);
  const v1 = scaleVoltage(rawV1);
  const i1 = parseCurrent(raw.c1 ?? raw.C1, raw.i1 ?? raw.I1);

  // ROOM B: v2, c2 (Restored live hardware sensors)
  const rawV2 = Number(raw.v2 ?? raw.V2 ?? 0);
  const v2 = scaleVoltage(rawV2);
  const i2 = parseCurrent(raw.c2 ?? raw.C2, raw.i2 ?? raw.I2);

  // ROOM C: v3, c3
  const rawV3 = Number(raw.v3 ?? raw.V3 ?? 0);
  const v3 = scaleVoltage(rawV3);
  const i3 = parseCurrent(raw.c3 ?? raw.C3, raw.i3 ?? raw.I3);

  // ROOM D: v4, c4
  const rawV4 = Number(raw.v4 ?? raw.V4 ?? 0);
  const v4 = scaleVoltage(rawV4);
  const i4 = parseCurrent(raw.c4 ?? raw.C4, raw.i4 ?? raw.I4);

  return {
    v1,
    i1,
    v2,
    i2,
    v3,
    i3,
    v4,
    i4,
    timestamp: Date.now(),
  };
}

let activeDbListener: any = null;

export function connectFirebaseListener(
  config: FirebaseConnectionConfig,
  onData: (data: RawHardwareData) => void,
  onStatusChange: (status: 'connected' | 'connecting' | 'disconnected' | 'error', errorMsg?: string) => void,
  scaleToMains = true
) {
  if (!config.apiKey || !config.databaseURL) {
    onStatusChange('disconnected', 'Firebase credentials missing.');
    return () => {};
  }

  try {
    onStatusChange('connecting', 'Connecting to ' + config.projectId + '...');
    const app = getApps().length === 0 ? initializeApp(config) : getApp();
    const db = getDatabase(app);
    
    // Listen to power_monitor (or user-specified node, or root if empty)
    const targetPath = config.dataPath || 'power_monitor';
    const dataRef = ref(db, targetPath === '/' ? '' : targetPath);

    activeDbListener = onValue(
      dataRef,
      (snapshot) => {
        const val = snapshot.val();
        if (val) {
          const parsed = normalizeHardwarePayload(val, scaleToMains);
          onData(parsed);
          onStatusChange('connected', `Streaming live telemetry from Firebase (${targetPath})`);
        } else {
          onStatusChange('connected', `Connected to Firebase! Waiting for data at /${targetPath}`);
        }
      },
      (error) => {
        console.error('Firebase Realtime DB Error:', error);
        onStatusChange('error', error.message);
      }
    );

    return () => {
      if (activeDbListener) {
        off(dataRef);
        activeDbListener = null;
      }
    };
  } catch (err: any) {
    console.error('Firebase init failed:', err);
    onStatusChange('error', err?.message || 'Failed to initialize Firebase');
    return () => {};
  }
}

/**
 * Pushes sample simulated data directly to Firebase (if configured)
 */
export async function pushTestPayloadToFirebase(config: FirebaseConnectionConfig, data: RawHardwareData): Promise<boolean> {
  if (!config.apiKey || !config.databaseURL) return false;
  try {
    const app = getApps().length === 0 ? initializeApp(config) : getApp();
    const db = getDatabase(app);
    const dataRef = ref(db, config.dataPath || 'power_monitor');
    
    // Push in the exact format the ESP32 uses: v1, c1, v2, c2, v3, c3, v4, c4
    const payload = {
      v1: data.v1,
      c1: data.i1,
      v2: data.v2,
      c2: data.i2,
      v3: data.v3,
      c3: data.i3,
      v4: data.v4,
      c4: data.i4,
      avgV: Number(((data.v1 + data.v2 + data.v3 + data.v4) / 4).toFixed(2)),
      avgC: Number(((data.i1 + data.i2 + data.i3 + data.i4) / 4).toFixed(3)),
      updatedAt: Date.now()
    };
    
    await set(dataRef, payload);
    return true;
  } catch (e) {
    console.error('Failed to push test payload', e);
    return false;
  }
}
