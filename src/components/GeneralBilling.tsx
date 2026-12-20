import React, { useState } from 'react';
import { 
  Receipt, 
  Zap, 
  Flame, 
  IndianRupee, 
  TrendingUp, 
  PieChart, 
  AlertCircle, 
  CheckCircle2, 
  Download, 
  Leaf, 
  Lightbulb, 
  ShieldAlert, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { RoomData, OverallBillingSummary, EnergySavingTip } from '../types';
import { UNIT_RATE_INR } from '../services/energyEngine';

interface GeneralBillingProps {
  summary: OverallBillingSummary;
  rooms: RoomData[];
  tips: EnergySavingTip[];
  onSelectRoom: (roomId: string) => void;
  onBackToHouse: () => void;
}

export const GeneralBilling: React.FC<GeneralBillingProps> = ({
  summary,
  rooms,
  tips,
  onSelectRoom,
  onBackToHouse,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'tips' | 'tariff' | 'export'>('overview');

  // Export CSV Report for 7th Sem Academics
  const handleExportCSV = () => {
    const headers = ['Room Name,Bulb Description,Voltage (V),Current (A),Power (W),Energy (kWh),Cost (INR @ Rs 8),Status\n'];
    const rows = rooms.map(
      (r) =>
        `"${r.name}","${r.bulbName}",${r.voltage.toFixed(2)},${r.current.toFixed(3)},${r.power.toFixed(2)},${r.energyKWh.toFixed(4)},${r.costINR.toFixed(2)},${r.status}`
    );
    const summaryRow = `\n"TOTAL / HOUSEHOLD","-",${summary.avgVoltage.toFixed(1)},"-",${summary.totalPowerWatts.toFixed(2)},${summary.totalEnergyKWh.toFixed(4)},${summary.totalCostINR.toFixed(2)},"Active Bulbs: ${summary.activeBulbsCount}"`;
    
    const blob = new Blob([headers.join('') + rows.join('\n') + summaryRow], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Electricity_Monitoring_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-[1500px] mx-auto px-4 lg:px-8 py-6 pb-24 space-y-6">
      
      {/* Page Title & Navigation Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-vice-darkpurple via-[#120E29] to-[#0A0815] border border-vice-pink/30 shadow-neon-pink">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-vice-pink px-2.5 py-0.5 rounded-full bg-vice-pink/15 border border-vice-pink/30">
              Billing Center
            </span>
            <span className="text-xs font-mono text-gray-400">Tariff: ₹{UNIT_RATE_INR.toFixed(2)} / kWh Unit</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-display font-black tracking-wide text-white uppercase">
            Whole House Electrical Billing & Analytics
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 font-mono mt-1">
            Aggregated telemetry across 4 monitored rooms & 8 ESP32 dual-sensor pairs
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D173D] hover:bg-[#2A2255] text-vice-cyan border border-vice-cyan/30 text-xs font-mono font-bold uppercase tracking-wider transition-all shadow-neon-cyan"
          >
            <Download className="w-4 h-4" />
            <span>Export Academic CSV</span>
          </button>

          <button
            onClick={onBackToHouse}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-vice-pink to-vice-sunset text-white text-xs font-mono font-bold uppercase tracking-wider transition-all shadow-neon-pink hover:opacity-90"
          >
            <span>Back to 3D Villa</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Aggregate KPI Cards (GTA VI Neon Vice Style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Live Load */}
        <div className="p-5 rounded-2xl bg-[#100D22] border border-[#27223D] relative overflow-hidden group hover:border-vice-cyan/50 transition-all">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-2">
            <span>Household Live Power</span>
            <div className="p-2 rounded-xl bg-vice-cyan/15 text-vice-cyan">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-mono font-black text-vice-cyan">
            {summary.totalPowerWatts.toFixed(1)} <span className="text-sm font-normal text-gray-400">W</span>
          </div>
          <div className="text-xs text-gray-400 font-mono mt-2 flex items-center justify-between">
            <span>Peak: {summary.peakPowerWatts.toFixed(0)}W</span>
            <span className="text-emerald-400">{summary.activeBulbsCount} of 4 Bulbs ON</span>
          </div>
        </div>

        {/* Total Energy Consumed (kWh) */}
        <div className="p-5 rounded-2xl bg-[#100D22] border border-[#27223D] relative overflow-hidden group hover:border-vice-pink/50 transition-all">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-2">
            <span>Accumulated Units</span>
            <div className="p-2 rounded-xl bg-vice-pink/15 text-vice-pink">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-mono font-black text-vice-pink">
            {summary.totalEnergyKWh.toFixed(4)} <span className="text-sm font-normal text-gray-400">kWh</span>
          </div>
          <div className="text-xs text-gray-400 font-mono mt-2">
            <span>Riemann Sum: Σ P × Δt / 3.6×10⁶</span>
          </div>
        </div>

        {/* Current Total Bill */}
        <div className="p-5 rounded-2xl bg-[#100D22] border border-[#27223D] relative overflow-hidden group hover:border-emerald-500/50 transition-all">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-2">
            <span>Current Total Bill</span>
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-mono font-black text-emerald-400">
            ₹{summary.totalCostINR.toFixed(2)}
          </div>
          <div className="text-xs text-gray-400 font-mono mt-2">
            <span>Units × ₹8.00 / kWh</span>
          </div>
        </div>

        {/* Projected Monthly Household Bill */}
        <div className="p-5 rounded-2xl bg-[#100D22] border border-[#27223D] relative overflow-hidden group hover:border-amber-500/50 transition-all">
          <div className="flex items-center justify-between text-gray-400 text-xs font-mono mb-2">
            <span>Projected 30-Day Bill</span>
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-mono font-black text-amber-400">
            ₹{summary.projectedMonthlyCostINR.toFixed(2)}
          </div>
          <div className="text-xs text-gray-400 font-mono mt-2 flex items-center justify-between">
            <span>Carbon: {summary.carbonFootprintKg} kg CO₂</span>
            <span className="text-vice-pink font-semibold">Monthly Est</span>
          </div>
        </div>

      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-[#27223D] pb-3">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all ${
            activeTab === 'overview'
              ? 'bg-vice-pink text-white shadow-neon-pink'
              : 'bg-[#120F26] text-gray-400 hover:text-white border border-[#27223D]'
          }`}
        >
          Room Consumption Matrix
        </button>

        <button
          onClick={() => setActiveTab('tips')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all flex items-center gap-1.5 ${
            activeTab === 'tips'
              ? 'bg-vice-cyan text-black shadow-neon-cyan'
              : 'bg-[#120F26] text-gray-400 hover:text-white border border-[#27223D]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Smart Energy Saving Tips ({tips.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('tariff')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold tracking-wider uppercase transition-all ${
            activeTab === 'tariff'
              ? 'bg-vice-purple text-white'
              : 'bg-[#120F26] text-gray-400 hover:text-white border border-[#27223D]'
          }`}
        >
          Tariff Formulae & Calculations
        </button>
      </div>

      {/* TAB 1: ROOM CONSUMPTION MATRIX & PERCENTAGE BREAKDOWN */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          
          {/* Visual Percentage Breakdown Bar */}
          <div className="p-5 rounded-2xl bg-[#100D22] border border-[#27223D]">
            <div className="flex items-center justify-between text-xs font-mono text-gray-400 mb-3">
              <span className="uppercase font-bold text-gray-200">Household Energy Distribution %</span>
              <span>Total: {summary.totalEnergyKWh.toFixed(3)} kWh</span>
            </div>

            {/* Stacked Percentage Bar */}
            <div className="h-6 w-full rounded-xl overflow-hidden flex bg-[#1A1636] p-1 gap-1">
              {summary.costBreakdown.map((item) => (
                <div
                  key={item.roomId}
                  style={{
                    width: `${Math.max(5, item.percentage)}%`,
                    backgroundColor: item.color,
                  }}
                  className="h-full rounded-lg transition-all duration-500 relative group cursor-pointer"
                  title={`${item.roomName}: ${item.percentage}%`}
                />
              ))}
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
              {summary.costBreakdown.map((item) => (
                <div
                  key={item.roomId}
                  onClick={() => onSelectRoom(item.roomId)}
                  className="flex items-center gap-2 p-2 rounded-xl bg-[#141129] border border-[#27223D] cursor-pointer hover:border-gray-500 transition-colors"
                >
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <div className="truncate">
                    <div className="text-xs font-bold text-white truncate">{item.roomName}</div>
                    <div className="text-[10px] font-mono text-gray-400">
                      {item.percentage}% ({item.energyKWh.toFixed(2)} kWh)
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4-Room Detailed Table */}
          <div className="rounded-2xl bg-[#100D22] border border-[#27223D] overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#181432] text-gray-400 uppercase text-[10px] tracking-wider border-b border-[#27223D]">
                  <tr>
                    <th className="py-3.5 px-4">Room & Bulb</th>
                    <th className="py-3.5 px-4">Live Voltage</th>
                    <th className="py-3.5 px-4">Live Current</th>
                    <th className="py-3.5 px-4">Live Power</th>
                    <th className="py-3.5 px-4">Units (kWh)</th>
                    <th className="py-3.5 px-4">Cost (@₹8)</th>
                    <th className="py-3.5 px-4">Monthly Proj</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#231E3D] text-gray-200">
                  {rooms.map((room) => (
                    <tr
                      key={room.id}
                      className="hover:bg-[#16122E] transition-colors cursor-pointer"
                      onClick={() => onSelectRoom(room.id)}
                    >
                      <td className="py-4 px-4 flex items-center gap-3">
                        <div
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: room.color }}
                        />
                        <div>
                          <div className="font-bold text-white text-sm">{room.name}</div>
                          <div className="text-[10px] text-gray-400">{room.bulbName}</div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-vice-cyan font-bold">{room.voltage.toFixed(1)} V</td>
                      <td className="py-4 px-4 text-vice-sunset font-bold">{room.current.toFixed(3)} A</td>
                      <td className="py-4 px-4 font-bold text-white">{room.power.toFixed(1)} W</td>
                      <td className="py-4 px-4 font-bold text-vice-pink">{room.energyKWh.toFixed(4)} kWh</td>
                      <td className="py-4 px-4 font-bold text-emerald-400">₹{room.costINR.toFixed(2)}</td>
                      <td className="py-4 px-4 text-amber-400 font-bold">₹{room.monthlyProjectedCostINR.toFixed(2)}</td>
                      <td className="py-4 px-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectRoom(room.id);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-vice-pink/15 hover:bg-vice-pink text-vice-pink hover:text-white transition-all text-[11px] font-bold uppercase tracking-wider"
                        >
                          View 3D
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: SMART ENERGY SAVING TIPS SECTION */}
      {/* User Requirement: "in which energy saving tips should be there , all the algorithms and formulaes and data saving should be done by you" */}
      {activeTab === 'tips' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#171133] to-[#0f0c24] border border-vice-cyan/30 flex items-center justify-between">
            <div>
              <h2 className="text-base font-display font-bold text-white uppercase flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-vice-cyan" />
                <span>Algorithmic Energy Auditing & Savings Roadmap</span>
              </h2>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Dynamic load analysis evaluating power factors, phantom current, and high-wattage inefficiencies
              </p>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase font-mono text-gray-400">Potential Monthly Savings</div>
              <div className="text-xl font-mono font-extrabold text-emerald-400">
                ₹{tips.reduce((acc, t) => acc + t.impactINR, 0)} / mo
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tips.map((tip) => (
              <div
                key={tip.id}
                className={`p-5 rounded-2xl bg-[#100D22] border transition-all ${
                  tip.category === 'critical'
                    ? 'border-vice-pink/40 shadow-neon-pink'
                    : tip.category === 'optimization'
                    ? 'border-vice-cyan/40 shadow-neon-cyan'
                    : 'border-[#27223D]'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={`p-2 rounded-xl ${
                        tip.category === 'critical'
                          ? 'bg-vice-pink/20 text-vice-pink'
                          : tip.category === 'optimization'
                          ? 'bg-vice-cyan/20 text-vice-cyan'
                          : 'bg-emerald-500/20 text-emerald-400'
                      }`}
                    >
                      {tip.category === 'critical' ? (
                        <ShieldAlert className="w-4 h-4" />
                      ) : (
                        <Lightbulb className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{tip.title}</h3>
                      <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider">
                        {tip.category}
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-bold text-emerald-400 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                    Save ~₹{tip.impactINR}/mo
                  </span>
                </div>

                <p className="text-xs text-gray-300 font-sans mb-3 leading-relaxed">
                  {tip.description}
                </p>

                <div className="p-3 rounded-xl bg-[#16122d] border border-[#27223D] text-xs font-sans text-gray-300">
                  <span className="font-semibold text-white">Recommended Action: </span>
                  {tip.actionableStep}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: TARIFF FORMULAE & MATHEMATICAL MODEL */}
      {activeTab === 'tariff' && (
        <div className="p-6 rounded-2xl bg-[#100D22] border border-[#27223D] space-y-4">
          <h2 className="text-lg font-display font-bold text-white uppercase">
            Mathematical Equations & Electrical Algorithms
          </h2>
          <p className="text-xs text-gray-400 font-mono">
            Embedded into the software layer for academic validation
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            
            <div className="p-4 rounded-xl bg-[#16122E] border border-[#29224D] space-y-2">
              <div className="text-xs font-mono uppercase text-vice-cyan font-bold">1. Active Power Equation</div>
              <div className="text-sm font-mono text-white p-2 rounded bg-black/40">
                P(t) = V_RMS(t) × I_RMS(t) × cos(φ)
              </div>
              <p className="text-xs text-gray-400">
                Where V_RMS and I_RMS are the digitized live values from the voltage and current sensor pairs, with power factor cos(φ) calibrated to 0.96 for inductive/resistive domestic illumination.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#16122E] border border-[#29224D] space-y-2">
              <div className="text-xs font-mono uppercase text-vice-pink font-bold">2. Energy Integration (Riemann Sum)</div>
              <div className="text-sm font-mono text-white p-2 rounded bg-black/40">
                E(kWh) = Σ [ (P(t) + P(t-Δt)) / 2 ] × (Δt / 3600000)
              </div>
              <p className="text-xs text-gray-400">
                Trapezoidal numerical integration computes continuous energy consumption in kilowatt-hours (kWh) across sampling intervals Δt = 1.0 second.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#16122E] border border-[#29224D] space-y-2">
              <div className="text-xs font-mono uppercase text-emerald-400 font-bold">3. Indian Domestic Tariff Billing</div>
              <div className="text-sm font-mono text-white p-2 rounded bg-black/40">
                Cost(INR) = Total Energy (kWh) × ₹8.00 / Unit
              </div>
              <p className="text-xs text-gray-400">
                Standard state electricity board tier rate calibrated to ₹8.00 per unit without hidden slab surcharges.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#16122E] border border-[#29224D] space-y-2">
              <div className="text-xs font-mono uppercase text-amber-400 font-bold">4. Predictive 30-Day Monthly Projection</div>
              <div className="text-sm font-mono text-white p-2 rounded bg-black/40">
                Bill_proj = (P_active / 1000) × T_daily(hrs) × 30 × ₹8.00
              </div>
              <p className="text-xs text-gray-400">
                Forecasts the end-of-month electricity bill based on current run-time behavioral telemetry.
              </p>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
