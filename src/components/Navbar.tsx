import React from 'react';
import { 
  Zap, 
  Flame, 
  Database, 
  Sliders, 
  Receipt, 
  Home, 
  Radio, 
  ShieldCheck, 
  Sparkles 
} from 'lucide-react';
import { OverallBillingSummary, FirebaseConnectionConfig } from '../types';

interface NavbarProps {
  summary: OverallBillingSummary;
  firebaseConfig: FirebaseConnectionConfig;
  activeView: 'house' | 'billing';
  setActiveView: (view: 'house' | 'billing') => void;
  selectedRoomId: string | null;
  onResetView: () => void;
  onOpenFirebaseModal: () => void;
  onToggleSimulator: () => void;
  isSimulatorActive: boolean;
  scaleToMains?: boolean;
  onToggleScaleToMains?: () => void;
  isActivelyReceiving?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  summary,
  firebaseConfig,
  activeView,
  setActiveView,
  selectedRoomId,
  onResetView,
  onOpenFirebaseModal,
  onToggleSimulator,
  isSimulatorActive,
  scaleToMains = true,
  onToggleScaleToMains,
  isActivelyReceiving = false,
}) => {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-[#080811]/85 backdrop-blur-md border-b border-[#27223D]/80">
      <div className="max-w-[1780px] mx-auto px-4 lg:px-6 h-18 flex items-center justify-between gap-4">
        
        {/* Logo & Project Title */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-vice-pink via-vice-sunset to-vice-cyan p-[1.5px] shadow-neon-pink">
            <div className="w-full h-full bg-[#0E0D1B] rounded-[10px] flex items-center justify-center">
              <Zap className="w-5 h-5 text-vice-cyan animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg lg:text-xl font-display font-extrabold tracking-wide uppercase bg-gradient-to-r from-white via-pink-100 to-vice-cyan bg-clip-text text-transparent">
                Electricity Monitoring System
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-vice-pink/15 text-vice-pink border border-vice-pink/30 uppercase tracking-wider">
                <Sparkles className="w-2.5 h-2.5" /> GTA VI Edition
              </span>
            </div>
            <p className="text-[11px] text-gray-400 font-mono flex items-center gap-2">
              <span>7th Sem Academic Capstone</span>
              <span className="w-1 h-1 rounded-full bg-gray-500"></span>
              <span>4-Channel IoT Power Grid (ESP32)</span>
            </p>
          </div>
        </div>

        {/* Real-time Telemetry Mini-Ticker (GTA Vice HUD Style) */}
        <div className="hidden xl:flex items-center gap-3 bg-[#110F24]/90 px-4 py-2 rounded-xl border border-[#27223D]">
          {/* Total Instant Load */}
          <div className="flex items-center gap-2.5 pr-3 border-r border-[#27223D]">
            <div className="p-1.5 rounded-lg bg-vice-cyan/15 text-vice-cyan">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono tracking-wider text-gray-400">Total Live Load</div>
              <div className="text-sm font-mono font-bold text-vice-cyan">
                {summary.totalPowerWatts} <span className="text-xs font-normal text-gray-400">W</span>
              </div>
            </div>
          </div>

          {/* Accumulated Energy Units */}
          <div className="flex items-center gap-2.5 pr-3 border-r border-[#27223D]">
            <div className="p-1.5 rounded-lg bg-vice-pink/15 text-vice-pink">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono tracking-wider text-gray-400">Total Units (kWh)</div>
              <div className="text-sm font-mono font-bold text-vice-pink">
                {summary.totalEnergyKWh.toFixed(3)} <span className="text-xs font-normal text-gray-400">kWh</span>
              </div>
            </div>
          </div>

          {/* Accumulated Bill at ₹8/unit */}
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-vice-sunset/15 text-vice-sunset">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono tracking-wider text-gray-400">Current Bill (@₹8/u)</div>
              <div className="text-sm font-mono font-bold text-vice-sunset">
                ₹{summary.totalCostINR.toFixed(2)}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation & Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* House View / Billing View Buttons */}
          <button
            onClick={() => {
              setActiveView('house');
              onResetView();
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
              activeView === 'house' && !selectedRoomId
                ? 'bg-gradient-to-r from-vice-pink to-vice-sunset text-white shadow-neon-pink'
                : 'bg-[#15122B] text-gray-300 hover:text-white hover:bg-[#1E1A3D] border border-[#27223D]'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>3D House</span>
          </button>

          <button
            onClick={() => setActiveView('billing')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all ${
              activeView === 'billing'
                ? 'bg-gradient-to-r from-vice-cyan to-vice-blue text-black font-bold shadow-neon-cyan'
                : 'bg-[#15122B] text-gray-300 hover:text-white hover:bg-[#1E1A3D] border border-[#27223D]'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Billing & Energy Tips</span>
          </button>

          {/* Hardware / ESP32 Simulator Toggle */}
          <button
            onClick={onToggleSimulator}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold tracking-wide transition-all border ${
              isSimulatorActive
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                : 'bg-[#15122B] text-gray-400 border-[#27223D] hover:text-gray-200'
            }`}
            title="Toggle Live Hardware Simulation Deck"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">HW Simulator</span>
          </button>

          {/* Voltage Display Mode Toggle (Mains 230V vs Raw 2.78V) */}
          {onToggleScaleToMains && (
            <button
              onClick={onToggleScaleToMains}
              className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-mono font-bold tracking-wider transition-all border ${
                scaleToMains
                  ? 'bg-vice-pink/15 text-vice-pink border-vice-pink/40 shadow-neon-pink'
                  : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
              }`}
              title="Toggle between AC Mains (230V) scaled or Raw Sensor (2.78V) voltage"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{scaleToMains ? '230V Mains' : '2.78V Raw'}</span>
            </button>
          )}

          {/* Firebase Logo & Live Reception Status Indicator (User Requirement) */}
          <div className="flex flex-col items-center gap-1">
            <button
              onClick={onOpenFirebaseModal}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold tracking-wide transition-all border bg-[#15122B] text-gray-200 border-[#27223D] hover:border-vice-pink/50"
              title="Firebase Realtime Database Settings"
            >
              <Database className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-mono text-[11px] font-bold">Firebase</span>
            </button>

            {/* Red "LIVE" indicator if receiving, dull grey "NOT CONNECTED" if not */}
            {isActivelyReceiving ? (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-950/70 border border-red-500/60 shadow-[0_0_10px_rgba(239,68,68,0.7)] animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                <span className="text-[9px] font-mono font-black text-red-500 tracking-wider uppercase">
                  LIVE
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-900/60 border border-gray-700/40">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-500" />
                <span className="text-[9px] font-mono font-semibold text-gray-400 tracking-wider uppercase">
                  NOT CONNECTED
                </span>
              </div>
            )}
          </div>
        </div>

      </div>
    </header>
  );
};
