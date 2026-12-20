import { RawHardwareData, RoomData, OverallBillingSummary, EnergySavingTip, HistoricalPoint } from '../types';

export const UNIT_RATE_INR = 8.0; // ₹8 per unit (kWh)
const STORAGE_KEY_ENERGY = 'EMS_ACCUMULATED_ENERGY_V1';
const MAX_HISTORY_POINTS = 30;

export const INITIAL_ROOMS_META = [
  {
    id: 'room-a',
    index: 0,
    name: 'Room A',
    bulbName: 'Bulb A (Channel 1)',
    roomType: 'master' as const,
    color: '#00B4D8', // Electric Blue theme
    glowColor: '#48CAE4',
    loadType: 'Channel 1 Load (60W)',
  },
  {
    id: 'room-b',
    index: 1,
    name: 'Room B',
    bulbName: 'Bulb B (Channel 2)',
    roomType: 'living' as const,
    color: '#FF1E56', // GTA Neon Red theme
    glowColor: '#FF577F',
    loadType: 'Channel 2 Load (100W)',
  },
  {
    id: 'room-c',
    index: 2,
    name: 'Room C',
    bulbName: 'Bulb C (Channel 3)',
    roomType: 'kitchen' as const,
    color: '#FFD166', // Vibrant Yellow theme
    glowColor: '#FFE699',
    loadType: 'Channel 3 Load (40W)',
  },
  {
    id: 'room-d',
    index: 3,
    name: 'Room D',
    bulbName: 'Bulb D (Channel 4)',
    roomType: 'studio' as const,
    color: '#06D6A0', // Electric Green theme
    glowColor: '#52E5BA',
    loadType: 'Channel 4 Load (25W)',
  },
];

// Load accumulated energy from localStorage
export function loadPersistedEnergy(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ENERGY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.warn('Failed to load persisted energy', e);
  }
  return {
    'room-a': 1.42,
    'room-b': 3.18,
    'room-c': 0.89,
    'room-d': 2.05,
  };
}

export function savePersistedEnergy(energyMap: Record<string, number>) {
  try {
    localStorage.setItem(STORAGE_KEY_ENERGY, JSON.stringify(energyMap));
  } catch (e) {
    console.warn('Failed to save energy', e);
  }
}

export function resetAllPersistedEnergy(): Record<string, number> {
  const zeroMap: Record<string, number> = {
    'room-a': 0,
    'room-b': 0,
    'room-c': 0,
    'room-d': 0,
  };
  savePersistedEnergy(zeroMap);
  return zeroMap;
}

/**
 * Computes electrical metrics for each room given the 8 live sensor readings:
 * v1, i1, v2, i2, v3, i3, v4, i4
 */
export function processRawSensorReadings(
  raw: RawHardwareData,
  prevRooms: RoomData[],
  deltaSeconds: number
): { rooms: RoomData[]; summary: OverallBillingSummary; tips: EnergySavingTip[] } {
  const energyMap = loadPersistedEnergy();
  const pairs: [number, number][] = [
    [raw.v1, raw.i1],
    [raw.v2, raw.i2],
    [raw.v3, raw.i3],
    [raw.v4, raw.i4],
  ];

  const now = Date.now();
  const timeStr = new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const updatedRooms: RoomData[] = INITIAL_ROOMS_META.map((meta, idx) => {
    const [rawV, rawI] = pairs[idx];
    const prevRoom = prevRooms[idx];

    // Clean sanitized values
    const voltage = Math.max(0, Number(rawV.toFixed(2)));
    const current = Math.max(0, Number(rawI.toFixed(3)));
    
    // Detection of bulb ON/OFF state (threshold 0.02A and voltage > 1.0V)
    const isBulbOn = current > 0.02 && voltage > 1.0;
    
    // Power Factor: Typical resistive bulb ~0.98, inductive/electronic ~0.90
    const powerFactor = isBulbOn ? 0.96 : 1.0;
    
    // Active Power: P = V * I * PF (Watts)
    const power = isBulbOn ? Number((voltage * current * powerFactor).toFixed(2)) : 0;
    const apparentPower = isBulbOn ? Number((voltage * current).toFixed(2)) : 0;

    // Energy integration: Trapezoidal rule
    // dE (kWh) = (P_avg * dt_hours) / 1000 = (P_avg * dt_sec) / 3600000
    const prevPower = prevRoom ? prevRoom.power : power;
    const avgPower = (power + prevPower) / 2;
    const deltaKWh = (avgPower * deltaSeconds) / 3600000;

    const prevAccumulated = prevRoom?.energyKWh ?? (energyMap[meta.id] || 0);
    const accumulatedEnergyKWh = Number((prevAccumulated + deltaKWh).toFixed(5));
    energyMap[meta.id] = accumulatedEnergyKWh;

    // Cost in Rupees at ₹8 per unit
    const costINR = Number((accumulatedEnergyKWh * UNIT_RATE_INR).toFixed(2));

    // Projected Monthly Calculation:
    // If running 8 hours/day at this current power level
    // Monthly kWh = (power / 1000) * 8 hrs * 30 days
    const dailyHoursEquivalent = isBulbOn ? 8 : 4;
    const monthlyProjectedUnits = Number(((power / 1000) * dailyHoursEquivalent * 30).toFixed(2));
    const monthlyProjectedCostINR = Number((monthlyProjectedUnits * UNIT_RATE_INR).toFixed(2));

    // Status evaluation
    let status: RoomData['status'] = 'idle';
    if (isBulbOn) {
      if (power > 120) status = 'high_load';
      else if (voltage < 200 || voltage > 250) status = 'warning';
      else status = 'normal';
    }

    // Update history array
    const newPoint: HistoricalPoint = {
      timestamp: now,
      timeStr,
      voltage,
      current,
      power,
      energyKWh: accumulatedEnergyKWh,
      costINR,
    };

    const prevHistory = prevRoom ? prevRoom.history : [];
    const history = [...prevHistory.slice(-(MAX_HISTORY_POINTS - 1)), newPoint];

    return {
      ...meta,
      voltage,
      current,
      power,
      apparentPower,
      powerFactor,
      energyKWh: accumulatedEnergyKWh,
      costINR,
      monthlyProjectedUnits,
      monthlyProjectedCostINR,
      isBulbOn,
      history,
      status,
    };
  });

  // Save updated energy to storage
  savePersistedEnergy(energyMap);

  // Overall calculations
  const totalPowerWatts = Number(updatedRooms.reduce((acc, r) => acc + r.power, 0).toFixed(2));
  const totalEnergyKWh = Number(updatedRooms.reduce((acc, r) => acc + r.energyKWh, 0).toFixed(4));
  const totalCostINR = Number((totalEnergyKWh * UNIT_RATE_INR).toFixed(2));
  const projectedMonthlyCostINR = Number(updatedRooms.reduce((acc, r) => acc + r.monthlyProjectedCostINR, 0).toFixed(2));
  
  // Carbon Footprint: Average grid emission factor in India is ~0.82 kg CO2 per kWh
  const carbonFootprintKg = Number((totalEnergyKWh * 0.82).toFixed(3));
  
  const peakPowerWatts = Math.max(...updatedRooms.map(r => r.power), 0);
  const avgVoltage = Number((updatedRooms.reduce((acc, r) => acc + r.voltage, 0) / 4).toFixed(1));
  const activeBulbsCount = updatedRooms.filter(r => r.isBulbOn).length;

  // Breakdown percentages
  const costBreakdown = updatedRooms.map(r => ({
    roomId: r.id,
    roomName: r.name,
    energyKWh: r.energyKWh,
    costINR: r.costINR,
    percentage: totalEnergyKWh > 0 ? Number(((r.energyKWh / totalEnergyKWh) * 100).toFixed(1)) : 25,
    color: r.color,
  }));

  const mostConsuming = [...updatedRooms].sort((a, b) => b.energyKWh - a.energyKWh)[0];

  const summary: OverallBillingSummary = {
    totalPowerWatts,
    totalEnergyKWh,
    totalCostINR,
    projectedMonthlyCostINR,
    ratePerUnitINR: UNIT_RATE_INR,
    carbonFootprintKg,
    peakPowerWatts,
    avgVoltage,
    activeBulbsCount,
    mostConsumingRoomId: mostConsuming?.id || 'room-a',
    costBreakdown,
  };

  // Generate intelligent energy saving tips
  const tips = generateEnergySavingTips(updatedRooms, summary);

  return { rooms: updatedRooms, summary, tips };
}

/**
 * Intelligent Algorithm to analyze energy patterns and generate actionable tips with ₹ savings
 */
function generateEnergySavingTips(rooms: RoomData[], summary: OverallBillingSummary): EnergySavingTip[] {
  const tips: EnergySavingTip[] = [];

  // 1. Highest consuming room alert
  const highest = [...rooms].sort((a, b) => b.power - a.power)[0];
  if (highest && highest.power > 70) {
    const potentialSavingWatts = highest.power * 0.65; // switching to 9W/12W LED
    const monthlySavingINR = Number(((potentialSavingWatts / 1000) * 8 * 30 * UNIT_RATE_INR).toFixed(0));
    tips.push({
      id: 'tip-high-load',
      title: `High Load Detected in ${highest.name}`,
      category: 'critical',
      impactINR: monthlySavingINR,
      description: `${highest.bulbName} is currently drawing ${highest.power}W (${((highest.power / (summary.totalPowerWatts || 1)) * 100).toFixed(0)}% of household load).`,
      actionableStep: `Upgrade to a BEE 5-Star rated 9W LED to reduce ${highest.name}'s monthly bill from ₹${highest.monthlyProjectedCostINR} to approx ₹${Math.round(highest.monthlyProjectedCostINR * 0.3)}.`,
      relatedRoomId: highest.id,
      iconType: 'alert-triangle',
    });
  }

  // 2. Idle load / Phantom power detection
  const idleActiveRooms = rooms.filter(r => r.isBulbOn && r.power < 15);
  if (idleActiveRooms.length > 0) {
    tips.push({
      id: 'tip-phantom-load',
      title: 'Standby / Low-Lumen Residual Load',
      category: 'optimization',
      impactINR: 48,
      description: `${idleActiveRooms.map(r => r.name).join(', ')} is drawing idle current while not providing active primary illumination.`,
      actionableStep: 'Install motion-sensor or automated smart timer relays to cut power automatically when rooms are unoccupied.',
      iconType: 'zap-off',
    });
  }

  // 3. Grid Voltage Stability & Power Factor Analysis
  const abnormalVoltage = rooms.find(r => r.voltage > 0 && (r.voltage < 205 || r.voltage > 245));
  if (abnormalVoltage) {
    tips.push({
      id: 'tip-voltage-fluctuation',
      title: `Voltage Anomaly Detected (${abnormalVoltage.voltage}V)`,
      category: 'maintenance',
      impactINR: 120,
      description: `Mains voltage is outside the nominal 220V - 240V range in ${abnormalVoltage.name}. Operating loads at abnormal voltage overheats filaments and degrades ballast efficiency.`,
      actionableStep: 'Inspect neutral line grounding and consider installing a solid-state servo voltage stabilizer for domestic circuits.',
      relatedRoomId: abnormalVoltage.id,
      iconType: 'shield-alert',
    });
  }

  // 4. Overall Monthly Projection Optimization
  if (summary.projectedMonthlyCostINR > 800) {
    const targetSavings = Math.round(summary.projectedMonthlyCostINR * 0.28);
    tips.push({
      id: 'tip-peak-hours',
      title: 'Shift Non-Essential Lighting Away from Peak Hours',
      category: 'insight',
      impactINR: targetSavings,
      description: `At current usage rate, your combined electricity bill will reach ₹${summary.projectedMonthlyCostINR}/month across the 4 monitored rooms.`,
      actionableStep: `Limiting simultaneous usage of 4 bulbs during peak evening hours (7 PM - 10 PM) can save up to ₹${targetSavings} every billing cycle.`,
      iconType: 'trending-down',
    });
  } else {
    tips.push({
      id: 'tip-good-efficiency',
      title: 'Efficient Load Profile Maintained',
      category: 'insight',
      impactINR: 96,
      description: `Total instant power is lean at ${summary.totalPowerWatts}W. Carbon footprint is currently ${summary.carbonFootprintKg} kg CO2.`,
      actionableStep: 'Maintain staggered lighting schedules to keep maximum demand below sanctioned load limits.',
      iconType: 'leaf',
    });
  }

  return tips;
}
