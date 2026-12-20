import React, { useState, useEffect, useRef } from 'react';
import { 
  RawHardwareData, 
  RoomData, 
  OverallBillingSummary, 
  EnergySavingTip, 
  FirebaseConnectionConfig 
} from './types';
import { 
  processRawSensorReadings, 
  INITIAL_ROOMS_META, 
  UNIT_RATE_INR,
  resetAllPersistedEnergy
} from './services/energyEngine';
import { 
  DEFAULT_FIREBASE_CONFIG,
  loadFirebaseConfig, 
  saveFirebaseConfig, 
  connectFirebaseListener, 
  pushTestPayloadToFirebase 
} from './services/firebase';
import { Navbar } from './components/Navbar';
import { House3D } from './components/House3D';
import { RoomDetailView } from './components/RoomDetailView';
import { GeneralBilling } from './components/GeneralBilling';
import { HardwareSimulator } from './components/HardwareSimulator';
import { FirebaseConfigModal } from './components/FirebaseConfigModal';

export const App: React.FC = () => {
  // 1. Raw Sensor Readings from ESP32: Room A (v1, c1), Room B (0, 0), Room C (v3, c3), Room D (v4, c4)
  const [rawData, setRawData] = useState<RawHardwareData>({
    v1: 230.0,
    i1: 0.0,  // Room A (v1, c1)
    v2: 0.0,  // Room B (v2, c2) - Kept at 0 per user requirement
    i2: 0.0,
    v3: 230.0,
    i3: 0.0,  // Room C (v3, c3)
    v4: 230.0,
    i4: 0.0,  // Room D (v4, c4)
  });

  // Voltage scaling toggle (Auto-scale ~2.78V ADC sensor voltage to 230V AC mains RMS)
  const [scaleToMains, setScaleToMains] = useState<boolean>(true);

  // 2. Computed State
  const [rooms, setRooms] = useState<RoomData[]>([]);
  const [summary, setSummary] = useState<OverallBillingSummary>({
    totalPowerWatts: 0,
    totalEnergyKWh: 0,
    totalCostINR: 0,
    projectedMonthlyCostINR: 0,
    ratePerUnitINR: UNIT_RATE_INR,
    carbonFootprintKg: 0,
    peakPowerWatts: 0,
    avgVoltage: 230,
    activeBulbsCount: 0,
    mostConsumingRoomId: 'room-a',
    costBreakdown: [],
  });
  const [tips, setTips] = useState<EnergySavingTip[]>([]);

  // 3. Navigation & Interaction UI State
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'house' | 'billing'>('house');
  const [isSimulatorOpen, setIsSimulatorOpen] = useState<boolean>(false);
  const [isFirebaseModalOpen, setIsFirebaseModalOpen] = useState<boolean>(false);
  const [isPushingFirebase, setIsPushingFirebase] = useState<boolean>(false);

  // 4. Firebase Configuration & Listener State
  const [firebaseConfig, setFirebaseConfig] = useState<FirebaseConnectionConfig>(loadFirebaseConfig);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'connecting' | 'disconnected' | 'error'>('connecting');
  const [statusMessage, setStatusMessage] = useState<string>('Connecting to Firebase Realtime Database...');
  const [isActivelyReceiving, setIsActivelyReceiving] = useState<boolean>(false);

  const lastUpdateRef = useRef<number>(Date.now());
  const lastPacketTimeRef = useRef<number>(0);
  const prevRoomsRef = useRef<RoomData[]>([]);

  // Health check for live incoming packets from Firebase
  useEffect(() => {
    const timer = setInterval(() => {
      // If no packet received within the last 6 seconds or not connected, show NOT CONNECTED
      if (Date.now() - lastPacketTimeRef.current > 6000 || connectionStatus !== 'connected') {
        setIsActivelyReceiving(false);
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [connectionStatus]);

  // Run calculation cycle whenever rawData changes
  useEffect(() => {
    const now = Date.now();
    const deltaSeconds = Math.max(0.2, (now - lastUpdateRef.current) / 1000);
    lastUpdateRef.current = now;

    const result = processRawSensorReadings(rawData, prevRoomsRef.current, deltaSeconds);
    setRooms(result.rooms);
    setSummary(result.summary);
    setTips(result.tips);
    prevRoomsRef.current = result.rooms;
  }, [rawData]);

  // Firebase Realtime Listener Effect - Directly streams from user's power_monitor node
  useEffect(() => {
    if (firebaseConfig.useSimulator || !firebaseConfig.databaseURL || !firebaseConfig.apiKey) {
      setConnectionStatus('disconnected');
      setStatusMessage('Live Simulator Active.');
      setIsActivelyReceiving(false);
      return;
    }

    const unsubscribe = connectFirebaseListener(
      firebaseConfig,
      (incomingData) => {
        // Mark actively receiving data packet
        lastPacketTimeRef.current = Date.now();
        setIsActivelyReceiving(true);
        setRawData(incomingData);
      },
      (status, msg) => {
        setConnectionStatus(status);
        if (msg) setStatusMessage(msg);
        if (status !== 'connected') {
          setIsActivelyReceiving(false);
        }
      },
      scaleToMains
    );

    return () => {
      unsubscribe();
    };
  }, [firebaseConfig, scaleToMains]);

  // Clear all previous reading data and start completely fresh from zero (User Requirement)
  const handleClearAllData = () => {
    resetAllPersistedEnergy();
    prevRoomsRef.current = [];
    const baseVoltage = scaleToMains ? 230.0 : 2.78;
    setRawData({
      v1: baseVoltage,
      i1: 0,
      v2: baseVoltage,
      i2: 0,
      v3: baseVoltage,
      i3: 0,
      v4: baseVoltage,
      i4: 0,
    });
    const resetResult = processRawSensorReadings(
      { v1: 0, i1: 0, v2: 0, i2: 0, v3: 0, i3: 0, v4: 0, i4: 0 },
      [],
      1
    );
    setRooms(resetResult.rooms);
    setSummary(resetResult.summary);
    setTips(resetResult.tips);
  };

  // Save updated Firebase settings
  const handleSaveFirebaseConfig = (newConfig: FirebaseConnectionConfig) => {
    setFirebaseConfig(newConfig);
    saveFirebaseConfig(newConfig);
  };

  // Push current simulator test payload to Firebase
  const handlePushTestPayload = async () => {
    setIsPushingFirebase(true);
    const success = await pushTestPayloadToFirebase(firebaseConfig, rawData);
    setIsPushingFirebase(false);
    if (success) {
      alert('Success! Telemetry pushed to Firebase Realtime Database node: ' + firebaseConfig.dataPath);
    } else {
      alert('Could not push to Firebase. Please check your API Key & Database URL.');
    }
  };

  // Find currently selected room
  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#080811] text-gray-100 flex flex-col font-sans">
      
      {/* Top HUD Navigation Bar */}
      <Navbar
        summary={summary}
        firebaseConfig={firebaseConfig}
        activeView={activeView}
        setActiveView={setActiveView}
        selectedRoomId={selectedRoomId}
        onResetView={() => setSelectedRoomId(null)}
        onOpenFirebaseModal={() => setIsFirebaseModalOpen(true)}
        onToggleSimulator={() => setIsSimulatorOpen((prev) => !prev)}
        isSimulatorActive={isSimulatorOpen}
        scaleToMains={scaleToMains}
        onToggleScaleToMains={() => setScaleToMains((prev) => !prev)}
        isActivelyReceiving={isActivelyReceiving}
      />

      {/* Main Content Area */}
      <main className="relative flex-1 w-full h-[calc(100vh-4.5rem)] mt-18 overflow-hidden">
        
        {/* VIEW 1: 3D VILLA HOUSE VIEW */}
        <div className={`relative w-full h-full ${activeView === 'house' ? 'block' : 'hidden'}`}>
          <House3D
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            onSelectRoom={(id) => setSelectedRoomId(id)}
          />

          {/* ROOM DETAIL SLIDE-OVER (When clicked into a room) */}
          {selectedRoomId && selectedRoom && (
            <RoomDetailView
              room={selectedRoom}
              allRooms={rooms}
              onClose={() => setSelectedRoomId(null)}
              onSelectRoom={(id) => setSelectedRoomId(id)}
            />
          )}
        </div>

        {/* VIEW 2: GENERAL BILLING & ENERGY SAVING TIPS */}
        <div className={`w-full h-full overflow-y-auto ${activeView === 'billing' ? 'block' : 'hidden'}`}>
          <GeneralBilling
            summary={summary}
            rooms={rooms}
            tips={tips}
            onSelectRoom={(roomId) => {
              setSelectedRoomId(roomId);
              setActiveView('house');
            }}
            onBackToHouse={() => {
              setSelectedRoomId(null);
              setActiveView('house');
            }}
          />
        </div>

      </main>

      {/* HARDWARE ESP32 SIMULATOR DOCK */}
      {isSimulatorOpen && (
        <HardwareSimulator
          rawData={rawData}
          rooms={rooms}
          onUpdateRawData={setRawData}
          onClose={() => setIsSimulatorOpen(false)}
          onPushToFirebase={firebaseConfig.apiKey ? handlePushTestPayload : undefined}
          isPushingToFirebase={isPushingFirebase}
          onClearAllData={handleClearAllData}
        />
      )}

      {/* FIREBASE CONFIGURATION & FIRMWARE CODE MODAL */}
      {isFirebaseModalOpen && (
        <FirebaseConfigModal
          config={firebaseConfig}
          onSave={handleSaveFirebaseConfig}
          onClose={() => setIsFirebaseModalOpen(false)}
          connectionStatus={connectionStatus}
          statusMessage={statusMessage}
        />
      )}

    </div>
  );
};

export default App;
