import React, { useState } from 'react';
import { 
  Sliders, 
  X, 
  Power, 
  Zap, 
  Flame, 
  RefreshCw, 
  AlertTriangle, 
  Sparkles,
  Send,
  Trash2,
  CheckCircle2
} from 'lucide-react';
import { RawHardwareData, RoomData } from '../types';

interface HardwareSimulatorProps {
  rawData: RawHardwareData;
  rooms: RoomData[];
  onUpdateRawData: (data: RawHardwareData) => void;
  onClose: () => void;
  onPushToFirebase?: () => void;
  isPushingToFirebase?: boolean;
  onClearAllData?: () => void;
}

export const HardwareSimulator: React.FC<HardwareSimulatorProps> = ({
  rawData,
  rooms,
  onUpdateRawData,
  onClose,
  onPushToFirebase,
  isPushingToFirebase,
  onClearAllData,
}) => {
  const [clearedConfirm, setClearedConfirm] = useState<boolean>(false);

  const handleClear = () => {
    if (onClearAllData) {
      onClearAllData();
      setClearedConfirm(true);
      setTimeout(() => setClearedConfirm(false), 2500);
    }
  };
  // Toggle individual bulb
  const handleToggleBulb = (index: number) => {
    const updated = { ...rawData };
    const typicalCurrents = [0.26, 0.43, 0.17, 0.11]; // ~60W, 100W, 40W, 25W

    if (index === 0) {
      updated.i1 = updated.i1 > 0.05 ? 0 : typicalCurrents[0];
    } else if (index === 1) {
      updated.i2 = updated.i2 > 0.05 ? 0 : typicalCurrents[1];
    } else if (index === 2) {
      updated.i3 = updated.i3 > 0.05 ? 0 : typicalCurrents[2];
    } else if (index === 3) {
      updated.i4 = updated.i4 > 0.05 ? 0 : typicalCurrents[3];
    }
    onUpdateRawData(updated);
  };

  // Adjust voltage
  const handleVoltageChange = (val: number) => {
    onUpdateRawData({
      ...rawData,
      v1: val,
      v2: val,
      v3: val,
      v4: val,
    });
  };

  // Quick Preset Scenarios (Ideal for Viva / College Demo)
  const applyPreset = (preset: 'all_on' | 'all_off' | 'surge' | 'sag' | 'balanced') => {
    if (preset === 'all_on') {
      onUpdateRawData({
        v1: 230.5, i1: 0.28,
        v2: 231.0, i2: 0.44,
        v3: 229.8, i3: 0.18,
        v4: 230.2, i4: 0.12,
      });
    } else if (preset === 'all_off') {
      onUpdateRawData({
        v1: 232.0, i1: 0,
        v2: 232.0, i2: 0,
        v3: 232.0, i3: 0,
        v4: 232.0, i4: 0,
      });
    } else if (preset === 'sag') {
      onUpdateRawData({
        v1: 194.0, i1: 0.32,
        v2: 193.5, i2: 0.51,
        v3: 195.0, i3: 0.20,
        v4: 194.2, i4: 0.14,
      });
    } else if (preset === 'surge') {
      onUpdateRawData({
        v1: 254.0, i1: 0.31,
        v2: 253.2, i2: 0.49,
        v3: 255.0, i3: 0.21,
        v4: 254.5, i4: 0.15,
      });
    } else if (preset === 'balanced') {
      onUpdateRawData({
        v1: 230.0, i1: 0.26,
        v2: 230.0, i2: 0.0,
        v3: 230.0, i3: 0.17,
        v4: 230.0, i4: 0.0,
      });
    }
  };

  return (
    <div className="fixed bottom-6 left-6 z-40 w-96 max-w-[calc(100vw-3rem)] bg-[#0d0a1d]/95 backdrop-blur-2xl p-4 sm:p-5 rounded-3xl border border-emerald-500/40 shadow-[0_10px_35px_rgba(16,185,129,0.25)] select-none animate-in fade-in slide-in-from-bottom-4 duration-300">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#27223D]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-display font-bold text-white uppercase tracking-wide">
              Hardware ESP32 Simulator
            </h3>
            <p className="text-[10px] text-gray-400 font-mono">
              Live Interactive 8-Sensor Signal Deck
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Preset Buttons for Examiner Demonstrations */}
      <div className="mt-3">
        <div className="text-[10px] uppercase font-mono text-gray-400 mb-1.5 flex items-center justify-between">
          <span>Demonstration Presets (Viva / Lab)</span>
          <Sparkles className="w-3 h-3 text-vice-pink" />
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => applyPreset('all_on')}
            className="py-1 px-2 rounded-lg bg-[#181335] hover:bg-[#251e50] text-[10px] font-mono text-gray-200 border border-[#2f275e] transition-colors"
          >
            All 4 ON
          </button>
          <button
            onClick={() => applyPreset('balanced')}
            className="py-1 px-2 rounded-lg bg-[#181335] hover:bg-[#251e50] text-[10px] font-mono text-gray-200 border border-[#2f275e] transition-colors"
          >
            2 ON / 2 OFF
          </button>
          <button
            onClick={() => applyPreset('all_off')}
            className="py-1 px-2 rounded-lg bg-[#181335] hover:bg-[#251e50] text-[10px] font-mono text-gray-200 border border-[#2f275e] transition-colors"
          >
            All OFF
          </button>
          <button
            onClick={() => applyPreset('sag')}
            className="py-1 px-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-[10px] font-mono text-amber-300 border border-amber-500/30 transition-colors"
          >
            Voltage Sag
          </button>
          <button
            onClick={() => applyPreset('surge')}
            className="py-1 px-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-[10px] font-mono text-red-300 border border-red-500/30 transition-colors"
          >
            Voltage Surge
          </button>
          <button
            onClick={() => {
              // Add natural random noise
              onUpdateRawData({
                v1: Number((228 + Math.random() * 5).toFixed(1)),
                i1: rawData.i1 > 0 ? Number((0.24 + Math.random() * 0.05).toFixed(3)) : 0,
                v2: Number((229 + Math.random() * 4).toFixed(1)),
                i2: rawData.i2 > 0 ? Number((0.41 + Math.random() * 0.06).toFixed(3)) : 0,
                v3: Number((228 + Math.random() * 5).toFixed(1)),
                i3: rawData.i3 > 0 ? Number((0.16 + Math.random() * 0.04).toFixed(3)) : 0,
                v4: Number((230 + Math.random() * 4).toFixed(1)),
                i4: rawData.i4 > 0 ? Number((0.10 + Math.random() * 0.03).toFixed(3)) : 0,
              });
            }}
            className="py-1 px-2 rounded-lg bg-[#181335] hover:bg-[#251e50] text-[10px] font-mono text-vice-cyan border border-vice-cyan/30 transition-colors flex items-center justify-center gap-1"
          >
            <RefreshCw className="w-2.5 h-2.5" /> Jitter
          </button>
        </div>
      </div>

      {/* 4 Bulb Toggle Switches */}
      <div className="mt-4 space-y-2">
        <div className="text-[10px] uppercase font-mono text-gray-400">
          Individual Bulb Relays & Sensors (8 Channels)
        </div>

        {rooms.map((room, idx) => {
          const current = idx === 0 ? rawData.i1 : idx === 1 ? rawData.i2 : idx === 2 ? rawData.i3 : rawData.i4;
          const isOn = current > 0.02;

          return (
            <div
              key={room.id}
              className="flex items-center justify-between p-2 rounded-xl bg-[#141029] border border-[#27223D]"
            >
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleToggleBulb(idx)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                    isOn
                      ? 'bg-amber-500 text-black shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                      : 'bg-gray-800 text-gray-400 hover:text-white'
                  }`}
                  title="Toggle this bulb load"
                >
                  <Power className="w-3.5 h-3.5" />
                </button>
                <div>
                  <div className="text-xs font-bold text-white leading-none flex items-center gap-1.5">
                    <span>{room.name}</span>
                  </div>
                  <div className="text-[9px] font-mono text-gray-400">
                    Ch {idx + 1}: V={room.voltage.toFixed(0)}V, I={current.toFixed(2)}A
                  </div>
                </div>
              </div>

              {/* Current Slider */}
              <input
                type="range"
                min="0"
                max="1.2"
                step="0.02"
                value={current}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  const updated = { ...rawData };
                  if (idx === 0) updated.i1 = val;
                  if (idx === 1) updated.i2 = val;
                  if (idx === 2) updated.i3 = val;
                  if (idx === 3) updated.i4 = val;
                  onUpdateRawData(updated);
                }}
                className="w-20 accent-vice-pink cursor-pointer"
              />
            </div>
          );
        })}
      </div>

      {/* Global Voltage Slider */}
      <div className="mt-3 p-2.5 rounded-xl bg-[#141029] border border-[#27223D]">
        <div className="flex items-center justify-between text-[10px] font-mono text-gray-300 mb-1">
          <span className="flex items-center gap-1">
            <Zap className="w-3 h-3 text-vice-cyan" />
            <span>Mains Voltage Level:</span>
          </span>
          <span className="font-bold text-vice-cyan">{rawData.v1.toFixed(1)} V</span>
        </div>
        <input
          type="range"
          min="180"
          max="265"
          step="1"
          value={rawData.v1}
          onChange={(e) => handleVoltageChange(parseFloat(e.target.value))}
          className="w-full accent-vice-cyan cursor-pointer"
        />
      </div>

      {/* Clear All Previous Readings / Reset to Fresh Start (User Requirement) */}
      <div className="mt-3 pt-3 border-t border-[#27223D]">
        <button
          onClick={handleClear}
          className={`w-full py-2 px-3 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all border ${
            clearedConfirm
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
              : 'bg-red-500/15 hover:bg-red-500/25 text-red-300 border-red-500/30'
          }`}
          title="Clears all stored energy kWh, costs, and historical readings to start fresh from 0"
        >
          {clearedConfirm ? (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>All Readings Cleared (0.00 kWh)</span>
            </>
          ) : (
            <>
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
              <span>Clear All Previous Readings (Reset)</span>
            </>
          )}
        </button>
      </div>

      {/* Push to Firebase Test Button */}
      {onPushToFirebase && (
        <button
          onClick={onPushToFirebase}
          disabled={isPushingToFirebase}
          className="mt-3 w-full py-2 rounded-xl bg-gradient-to-r from-vice-pink to-vice-sunset text-white text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-neon-pink hover:opacity-90 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isPushingToFirebase ? 'Pushing...' : 'Sync Data to Firebase'}</span>
        </button>
      )}

    </div>
  );
};
