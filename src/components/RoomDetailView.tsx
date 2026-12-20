import React, { useState } from 'react';
import { 
  X, 
  Zap, 
  Flame, 
  IndianRupee, 
  TrendingUp, 
  Clock, 
  ShieldCheck, 
  Activity, 
  ArrowLeft, 
  ArrowRight, 
  Sparkles, 
  Lightbulb,
  AlertTriangle,
  Calendar,
  BarChart2
} from 'lucide-react';
import { RoomData } from '../types';
import { UNIT_RATE_INR } from '../services/energyEngine';
import { LiveWaveformChart } from './LiveWaveformChart';

interface RoomDetailViewProps {
  room: RoomData;
  allRooms: RoomData[];
  onClose: () => void;
  onSelectRoom: (roomId: string) => void;
  onToggleBulb?: (roomIndex: number) => void;
}

export const RoomDetailView: React.FC<RoomDetailViewProps> = ({
  room,
  allRooms,
  onClose,
  onSelectRoom,
  onToggleBulb,
}) => {
  const [historyTab, setHistoryTab] = useState<'live' | 'hourly' | 'daily'>('live');

  // Navigation between rooms
  const currentIndex = allRooms.findIndex((r) => r.id === room.id);
  const prevRoom = allRooms[(currentIndex - 1 + allRooms.length) % allRooms.length];
  const nextRoom = allRooms[(currentIndex + 1) % allRooms.length];

  // Energy & Bill Calculations
  const livePowerWatts = room.power;
  const energyKWh = room.energyKWh;
  const costINR = room.costINR;
  const projectedMonthlyUnits = room.monthlyProjectedUnits;
  const projectedMonthlyINR = room.monthlyProjectedCostINR;

  // Hourly synthetic mock for historical analysis linking present to past
  const pastHourly = [
    { time: '12:00', power: Math.max(0, livePowerWatts * 0.8), units: (energyKWh * 0.12).toFixed(3) },
    { time: '14:00', power: Math.max(0, livePowerWatts * 0.4), units: (energyKWh * 0.22).toFixed(3) },
    { time: '16:00', power: Math.max(0, livePowerWatts * 0.6), units: (energyKWh * 0.38).toFixed(3) },
    { time: '18:00', power: Math.max(0, livePowerWatts * 1.1), units: (energyKWh * 0.58).toFixed(3) },
    { time: '20:00', power: livePowerWatts, units: (energyKWh * 0.82).toFixed(3) },
    { time: 'NOW', power: livePowerWatts, units: energyKWh.toFixed(3) },
  ];

  return (
    <div className="absolute right-0 top-18 bottom-0 w-full md:w-[480px] lg:w-[540px] z-40 bg-[#0c0a1a]/95 backdrop-blur-2xl border-l border-[#27223D] flex flex-col shadow-2xl transition-all duration-300 overflow-hidden">
      
      {/* Top Header Bar */}
      <div className="p-4 sm:p-5 border-b border-[#27223D] flex items-center justify-between gap-3 bg-gradient-to-r from-vice-darkpurple to-[#100D22]">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-lg"
            style={{
              backgroundColor: `${room.color}22`,
              color: room.color,
              border: `1px solid ${room.color}55`,
            }}
          >
            <Lightbulb className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-display font-extrabold text-white tracking-wide uppercase">
                {room.name}
              </h2>
              <span
                className="text-[10px] font-mono px-2 py-0.5 rounded-full uppercase font-bold border"
                style={{
                  backgroundColor: room.isBulbOn ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: room.isBulbOn ? '#34d399' : '#f87171',
                  borderColor: room.isBulbOn ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)',
                }}
              >
                {room.isBulbOn ? 'Bulb Active' : 'Bulb Off'}
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono">{room.bulbName}</p>
          </div>
        </div>

        {/* Room Switcher & Close */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectRoom(prevRoom.id)}
            className="p-1.5 rounded-lg bg-[#18152e] hover:bg-[#252044] text-gray-300 hover:text-white transition-colors border border-[#2e2947]"
            title={`Switch to ${prevRoom.name}`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => onSelectRoom(nextRoom.id)}
            className="p-1.5 rounded-lg bg-[#18152e] hover:bg-[#252044] text-gray-300 hover:text-white transition-colors border border-[#2e2947]"
            title={`Switch to ${nextRoom.name}`}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-vice-pink/15 hover:bg-vice-pink text-vice-pink hover:text-white transition-colors border border-vice-pink/30 ml-1"
            title="Exit Room to House View"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Scrollable Dashboard Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
        
        {/* Core Live Sensor Telemetry Cards */}
        <div className="grid grid-cols-2 gap-3">
          {/* Live Voltage */}
          <div className="p-3.5 rounded-2xl bg-[#120f26] border border-[#27223D] relative overflow-hidden">
            <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-1">
              <span>Live Voltage</span>
              <Zap className="w-3.5 h-3.5 text-vice-cyan" />
            </div>
            <div className="text-2xl font-mono font-extrabold text-vice-cyan">
              {room.voltage.toFixed(1)} <span className="text-xs font-normal text-gray-400">V RMS</span>
            </div>
            <div className="text-[10px] text-gray-400 font-mono mt-1 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${room.voltage > 210 && room.voltage < 245 ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              <span>{room.voltage > 210 && room.voltage < 245 ? 'Grid Stable' : 'Voltage Anomaly'}</span>
            </div>
          </div>

          {/* Live Current */}
          <div className="p-3.5 rounded-2xl bg-[#120f26] border border-[#27223D] relative overflow-hidden">
            <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-1">
              <span>Live Current</span>
              <Flame className="w-3.5 h-3.5 text-vice-sunset" />
            </div>
            <div className="text-2xl font-mono font-extrabold text-vice-sunset">
              {room.current.toFixed(3)} <span className="text-xs font-normal text-gray-400">A RMS</span>
            </div>
            <div className="text-[10px] text-gray-400 font-mono mt-1">
              <span>Sensor: ACS712 / Hall Pair</span>
            </div>
          </div>
        </div>

        {/* LIVE POWER CONSUMPTION & RUNNING METRICS */}
        <div className="p-4 rounded-2xl bg-[#14102c] border border-vice-pink/30 shadow-neon-pink">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-vice-pink" />
              <span className="text-xs uppercase font-mono font-bold tracking-wider text-gray-300">
                Live Active Power Consumption
              </span>
            </div>
            <span className="text-[10px] font-mono text-gray-400">P = V × I × PF</span>
          </div>

          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-3xl font-mono font-black text-white">{livePowerWatts.toFixed(1)}</span>
            <span className="text-sm font-mono text-vice-pink font-bold">Watts</span>
            <span className="text-xs text-gray-400 ml-auto font-mono">
              ({(livePowerWatts / 1000).toFixed(3)} kW)
            </span>
          </div>

          {/* Real-time Oscillating Waveform Graph (linking now with continuous live AC) */}
          <div className="rounded-xl bg-[#090814] p-2 border border-[#252042]">
            <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 px-1 mb-1">
              <span>Real-Time AC Power Waveform</span>
              <span className="text-vice-cyan font-semibold">Live 60 FPS Telemetry</span>
            </div>
            <LiveWaveformChart
              currentValue={livePowerWatts}
              voltage={room.voltage}
              color={room.color}
              height={70}
              unit="W"
            />
          </div>
        </div>

        {/* ACCUMULATED CONSUMPTION & RUPEES CALCULATION (₹8 per unit) */}
        <div className="p-4 rounded-2xl bg-[#110e24] border border-[#27223D]">
          <div className="text-xs uppercase font-mono font-bold tracking-wider text-gray-300 mb-3 flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-emerald-400" />
            <span>Energy & Monetary Billing (@ ₹8.00 / Unit)</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Units Consumed until now */}
            <div className="p-3 rounded-xl bg-[#181432] border border-[#2a244b]">
              <div className="text-[10px] uppercase font-mono text-gray-400">Energy (Until Now)</div>
              <div className="text-lg font-mono font-extrabold text-white mt-0.5">
                {energyKWh.toFixed(4)} <span className="text-xs text-vice-cyan">kWh</span>
              </div>
              <div className="text-[10px] text-gray-400 font-mono mt-1">
                Integrated ∫ P dt
              </div>
            </div>

            {/* Total Rupees Consumed until now */}
            <div className="p-3 rounded-xl bg-[#181432] border border-[#2a244b]">
              <div className="text-[10px] uppercase font-mono text-gray-400">Total Bill (Until Now)</div>
              <div className="text-lg font-mono font-extrabold text-emerald-400 mt-0.5">
                ₹{costINR.toFixed(2)}
              </div>
              <div className="text-[10px] text-gray-400 font-mono mt-1">
                Formula: Units × ₹8.00
              </div>
            </div>
          </div>
        </div>

        {/* MONTHLY PROJECTION INSIGHTS CARD */}
        {/* User Requirement: "more insights like if you used it like this for one month how much bill will come for that particular room" */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#1a133a] via-[#141029] to-[#0d0b1a] border border-vice-purple/40 shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-vice-purple text-xs font-mono font-bold uppercase tracking-wider">
              <Calendar className="w-4 h-4" />
              <span>30-Day Predictive Monthly Bill Insight</span>
            </div>
            <Sparkles className="w-3.5 h-3.5 text-vice-pink animate-pulse" />
          </div>

          <p className="text-xs text-gray-300 font-sans mb-3 leading-relaxed">
            If {room.name}'s bulb continues operating at current pattern:
          </p>

          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#0e0c1e]/80 border border-[#2c2452] mb-3">
            <div>
              <div className="text-[10px] uppercase font-mono text-gray-400">Projected Monthly Units</div>
              <div className="text-xl font-mono font-bold text-white mt-0.5">
                {projectedMonthlyUnits.toFixed(1)} <span className="text-xs text-vice-purple">kWh</span>
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-mono text-gray-400">Projected Monthly Bill</div>
              <div className="text-xl font-mono font-extrabold text-amber-400 mt-0.5">
                ₹{projectedMonthlyINR.toFixed(2)}
              </div>
            </div>
          </div>

          <div className="text-[11px] text-gray-300 bg-white/5 p-2 rounded-lg flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-vice-sunset shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-white">Smart Optimization: </span>
              {room.power > 50 ? (
                <span>
                  Replacing this {room.loadType} with a 9W BEE 5-Star LED will reduce this room's monthly bill from ₹{projectedMonthlyINR} to approx ₹{(projectedMonthlyINR * 0.18).toFixed(0)}, saving ₹{(projectedMonthlyINR * 0.82).toFixed(0)} every month!
                </span>
              ) : (
                <span>
                  This room is currently running on energy-efficient lighting. Maintaining this helps achieve lower tariff slab brackets.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* HISTORICAL & LIVE CONSUMPTION GRAPHS (Linking past to present) */}
        {/* User Requirement: "also add graphs of consumption live as well as older consumption also linkin them with now consumption etc" */}
        <div className="p-4 rounded-2xl bg-[#110e24] border border-[#27223D]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-vice-cyan" />
              <span className="text-xs uppercase font-mono font-bold tracking-wider text-gray-200">
                Consumption Timeline (Past to Present)
              </span>
            </div>

            <div className="flex items-center gap-1 bg-[#181432] p-0.5 rounded-lg border border-[#29224d]">
              <button
                onClick={() => setHistoryTab('live')}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold transition-all ${
                  historyTab === 'live' ? 'bg-vice-cyan text-black' : 'text-gray-400 hover:text-white'
                }`}
              >
                Recent
              </button>
              <button
                onClick={() => setHistoryTab('hourly')}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold transition-all ${
                  historyTab === 'hourly' ? 'bg-vice-cyan text-black' : 'text-gray-400 hover:text-white'
                }`}
              >
                Hourly Link
              </button>
            </div>
          </div>

          {historyTab === 'live' ? (
            <div className="space-y-2">
              <div className="text-[10px] text-gray-400 font-mono flex items-center justify-between">
                <span>Recent Live Sampling Stream ({room.history.length} frames)</span>
                <span className="text-emerald-400">Δt = 1.0s</span>
              </div>
              
              {/* Mini visual bar trail */}
              <div className="h-20 flex items-end gap-1 bg-[#090814] p-2 rounded-xl border border-[#231e3d] overflow-x-auto">
                {room.history.map((pt, i) => {
                  const maxP = Math.max(...room.history.map((h) => h.power), 100);
                  const heightPercent = Math.max(8, (pt.power / maxP) * 100);
                  return (
                    <div
                      key={i}
                      className="flex-1 min-w-[6px] rounded-t transition-all group relative"
                      style={{
                        height: `${heightPercent}%`,
                        backgroundColor: i === room.history.length - 1 ? '#00F0FF' : `${room.color}88`,
                      }}
                    >
                      <div className="hidden group-hover:block absolute bottom-full mb-1 left-1/2 -translate-x-1/2 bg-black/90 text-[9px] font-mono px-1.5 py-0.5 rounded border border-gray-700 whitespace-nowrap z-50 text-white">
                        {pt.timeStr}: {pt.power.toFixed(0)}W | ₹{pt.costINR}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[10px] font-mono text-gray-500">
                <span>Past 30s</span>
                <span className="text-vice-cyan font-bold">Now: {livePowerWatts}W</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-[10px] text-gray-400 font-mono">
                Hourly Consumption Curve linked to Present Time
              </div>
              <div className="space-y-1.5">
                {pastHourly.map((slot, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between p-2 rounded-lg text-xs font-mono border ${
                      slot.time === 'NOW'
                        ? 'bg-vice-pink/15 border-vice-pink/40 text-white font-bold'
                        : 'bg-[#16122d] border-[#29224d] text-gray-300'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-gray-400" />
                      <span>{slot.time}</span>
                    </span>
                    <span>{slot.power.toFixed(1)} W</span>
                    <span className="text-vice-sunset font-bold">{slot.units} kWh</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Technical Diagnostics */}
        <div className="p-3.5 rounded-xl bg-[#0d0c18] border border-[#27223D] text-[11px] font-mono text-gray-400 space-y-1">
          <div className="flex justify-between">
            <span>Apparent Power (S):</span>
            <span className="text-white font-bold">{room.apparentPower.toFixed(1)} VA</span>
          </div>
          <div className="flex justify-between">
            <span>Estimated Power Factor (cos φ):</span>
            <span className="text-vice-cyan font-bold">{room.powerFactor.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span>ESP32 ADC Resolution:</span>
            <span className="text-gray-300">12-bit (0-4095)</span>
          </div>
        </div>

      </div>

      {/* Footer Return Button */}
      <div className="p-4 border-t border-[#27223D] bg-[#0c0a1a]">
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-vice-pink via-vice-sunset to-vice-cyan text-white font-display font-extrabold uppercase text-xs tracking-wider shadow-neon-pink hover:opacity-95 transition-all flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit to Whole 3D House View</span>
        </button>
      </div>

    </div>
  );
};
