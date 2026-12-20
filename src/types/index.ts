export interface SensorReading {
  v: number; // Voltage in Volts (e.g. 230V)
  i: number; // Current in Amperes (e.g. 0.45A)
}

export interface RawHardwareData {
  v1: number;
  i1: number;
  v2: number;
  i2: number;
  v3: number;
  i3: number;
  v4: number;
  i4: number;
  timestamp?: number;
}

export interface HistoricalPoint {
  timestamp: number;
  timeStr: string;
  voltage: number;
  current: number;
  power: number; // in Watts
  energyKWh: number; // accumulated kWh
  costINR: number; // accumulated ₹
}

export interface RoomData {
  id: string; // 'room-1' | 'room-2' | 'room-3' | 'room-4'
  index: number; // 0, 1, 2, 3
  name: string;
  bulbName: string;
  roomType: 'master' | 'living' | 'kitchen' | 'studio';
  voltage: number; // V
  current: number; // A
  power: number; // Watts
  apparentPower: number; // VA
  powerFactor: number; // default 0.95
  energyKWh: number; // Total units (kWh) consumed until now
  costINR: number; // Total cost until now (₹8 per unit)
  monthlyProjectedUnits: number; // Projected kWh for 30 days
  monthlyProjectedCostINR: number; // Projected bill in ₹ for 30 days
  isBulbOn: boolean;
  history: HistoricalPoint[];
  color: string;
  glowColor: string;
  status: 'normal' | 'warning' | 'high_load' | 'idle';
  loadType: string;
}

export interface OverallBillingSummary {
  totalPowerWatts: number;
  totalEnergyKWh: number;
  totalCostINR: number;
  projectedMonthlyCostINR: number;
  ratePerUnitINR: number; // 8.00
  carbonFootprintKg: number; // 0.82 kg CO2 per kWh
  peakPowerWatts: number;
  avgVoltage: number;
  activeBulbsCount: number;
  mostConsumingRoomId: string;
  costBreakdown: {
    roomId: string;
    roomName: string;
    energyKWh: number;
    costINR: number;
    percentage: number;
    color: string;
  }[];
}

export interface EnergySavingTip {
  id: string;
  title: string;
  category: 'critical' | 'optimization' | 'insight' | 'maintenance';
  impactINR: number; // Potential ₹ saved per month
  description: string;
  actionableStep: string;
  relatedRoomId?: string;
  iconType: string;
}

export interface FirebaseConnectionConfig {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  databaseType: 'realtime' | 'firestore';
  dataPath: string; // e.g. "sensor_readings" or "esp32/data"
  isConfigured: boolean;
  isConnected: boolean;
  useSimulator: boolean;
}
