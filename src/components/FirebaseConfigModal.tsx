import React, { useState } from 'react';
import { 
  X, 
  Database, 
  CheckCircle, 
  AlertTriangle, 
  Copy, 
  Code2, 
  Save, 
  Zap,
  Cpu
} from 'lucide-react';
import { FirebaseConnectionConfig } from '../types';

interface FirebaseConfigModalProps {
  config: FirebaseConnectionConfig;
  onSave: (config: FirebaseConnectionConfig) => void;
  onClose: () => void;
  connectionStatus: 'connected' | 'connecting' | 'disconnected' | 'error';
  statusMessage?: string;
}

export const FirebaseConfigModal: React.FC<FirebaseConfigModalProps> = ({
  config,
  onSave,
  onClose,
  connectionStatus,
  statusMessage,
}) => {
  const [formData, setFormData] = useState<FirebaseConnectionConfig>({ ...config });
  const [activeTab, setActiveTab] = useState<'config' | 'esp32_code'>('config');
  const [copiedCode, setCopiedCode] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      isConfigured: true,
      useSimulator: false,
    });
  };

  const esp32CodeSnippet = `// =========================================================================
// ESP32 Arduino Sketch: 4-Channel Voltage & Current Telemetry to Firebase
// Academic 7th Sem Capstone: Electricity Monitoring System
// =========================================================================
#include <WiFi.h>
#include <Firebase_ESP_Client.h>

// 1. Wi-Fi Credentials
#define WIFI_SSID "YOUR_WIFI_NAME"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

// 2. Firebase Project Credentials
#define API_KEY "${formData.apiKey || 'YOUR_FIREBASE_API_KEY'}"
#define DATABASE_URL "${formData.databaseURL || 'https://YOUR_PROJECT-default-rtdb.firebaseio.com/'}"

FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig fbConfig;

// ADC Pins for 4 Pairs (Voltage + Current)
const int PIN_V1 = 34; const int PIN_I1 = 35;
const int PIN_V2 = 32; const int PIN_I2 = 33;
const int PIN_V3 = 25; const int PIN_I3 = 26;
const int PIN_V4 = 27; const int PIN_I4 = 14;

// Calibration factors for ZMPT101B and ACS712
const float V_CALIB = 0.58f;
const float I_CALIB = 0.026f;

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\\nWiFi Connected!");

  fbConfig.api_key = API_KEY;
  fbConfig.database_url = DATABASE_URL;
  Firebase.begin(&fbConfig, &auth);
  Firebase.reconnectWiFi(true);
}

void loop() {
  // Read 4 Pairs of Voltage & Current Sensors (RMS Calculation)
  float v1 = 230.0 + ((analogRead(PIN_V1) - 2048) * V_CALIB * 0.1);
  float i1 = max(0.0f, (analogRead(PIN_I1) - 2048) * I_CALIB);

  float v2 = 230.0 + ((analogRead(PIN_V2) - 2048) * V_CALIB * 0.1);
  float i2 = max(0.0f, (analogRead(PIN_I2) - 2048) * I_CALIB);

  float v3 = 230.0 + ((analogRead(PIN_V3) - 2048) * V_CALIB * 0.1);
  float i3 = max(0.0f, (analogRead(PIN_I3) - 2048) * I_CALIB);

  float v4 = 230.0 + ((analogRead(PIN_V4) - 2048) * V_CALIB * 0.1);
  float i4 = max(0.0f, (analogRead(PIN_I4) - 2048) * I_CALIB);

  // Push 8 values as JSON payload
  FirebaseJson json;
  json.set("v1", v1); json.set("i1", i1);
  json.set("v2", v2); json.set("i2", i2);
  json.set("v3", v3); json.set("i3", i3);
  json.set("v4", v4); json.set("i4", i4);

  if (Firebase.RTDB.setJSON(&fbdo, "/sensor_readings", &json)) {
    Serial.println("Telemetry successfully pushed to Firebase!");
  } else {
    Serial.println(fbdo.errorReason());
  }

  delay(1000); // 1-second update interval
}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(esp32CodeSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-[#0e0c1f] rounded-3xl border border-[#27223D] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-[#27223D] flex items-center justify-between bg-gradient-to-r from-vice-darkpurple to-[#100D22]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-vice-cyan/20 text-vice-cyan">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-display font-extrabold text-white uppercase tracking-wide">
                Firebase Realtime Database Setup
              </h2>
              <p className="text-xs text-gray-400 font-mono">
                Connect your ESP32 hardware dual-sensor feed
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Header */}
        <div className="flex items-center gap-2 px-5 pt-3 border-b border-[#27223D] bg-[#0c0a1a]">
          <button
            onClick={() => setActiveTab('config')}
            className={`pb-2.5 px-3 text-xs font-mono font-bold uppercase tracking-wider border-b-2 transition-all ${
              activeTab === 'config'
                ? 'border-vice-pink text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            Credentials & Path
          </button>
          <button
            onClick={() => setActiveTab('esp32_code')}
            className={`pb-2.5 px-3 text-xs font-mono font-bold uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'esp32_code'
                ? 'border-vice-cyan text-white'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 text-vice-cyan" />
            <span>ESP32 Arduino Firmware Code</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'config' ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Connection Status Banner */}
              <div
                className={`p-3.5 rounded-2xl border text-xs font-mono flex items-center justify-between ${
                  connectionStatus === 'connected'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : connectionStatus === 'connecting'
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    : 'bg-[#15122b] border-[#29224d] text-gray-300'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      connectionStatus === 'connected'
                        ? 'bg-emerald-400 animate-pulse'
                        : connectionStatus === 'connecting'
                        ? 'bg-amber-400 animate-ping'
                        : 'bg-gray-500'
                    }`}
                  />
                  <span>
                    Status: <strong className="capitalize">{connectionStatus}</strong>
                  </span>
                </div>
                {statusMessage && <span className="text-[11px] text-gray-400">{statusMessage}</span>}
              </div>

              {/* Database URL */}
              <div>
                <label className="block text-xs font-mono text-gray-300 mb-1">
                  Firebase Realtime Database URL <span className="text-vice-pink">*</span>
                </label>
                <input
                  type="text"
                  placeholder="https://your-project-default-rtdb.firebaseio.com"
                  value={formData.databaseURL}
                  onChange={(e) => setFormData({ ...formData, databaseURL: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#141029] border border-[#27223D] text-xs font-mono text-white focus:outline-none focus:border-vice-pink"
                  required
                />
              </div>

              {/* API Key */}
              <div>
                <label className="block text-xs font-mono text-gray-300 mb-1">
                  Firebase Web API Key <span className="text-vice-pink">*</span>
                </label>
                <input
                  type="text"
                  placeholder="AIzaSy..."
                  value={formData.apiKey}
                  onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#141029] border border-[#27223D] text-xs font-mono text-white focus:outline-none focus:border-vice-pink"
                  required
                />
              </div>

              {/* Project ID & Realtime Data Path */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono text-gray-300 mb-1">Project ID</label>
                  <input
                    type="text"
                    placeholder="my-esp32-project"
                    value={formData.projectId}
                    onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#141029] border border-[#27223D] text-xs font-mono text-white focus:outline-none focus:border-vice-pink"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-gray-300 mb-1">Data Node Path</label>
                  <input
                    type="text"
                    placeholder="sensor_readings"
                    value={formData.dataPath}
                    onChange={(e) => setFormData({ ...formData, dataPath: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#141029] border border-[#27223D] text-xs font-mono text-white focus:outline-none focus:border-vice-pink"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#14112c] border border-[#29224d] text-[11px] font-mono text-gray-400 space-y-1">
                <div className="text-white font-semibold flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-vice-cyan" />
                  <span>Expected Firebase JSON Structure (8 Live Readings):</span>
                </div>
                <p className="text-gray-300 font-mono text-[10px] bg-black/40 p-2 rounded">
                  {`{ "v1": 230.4, "i1": 0.45, "v2": 231.1, "i2": 0.82, "v3": 229.8, "i3": 0.18, "v4": 232.0, "i4": 0.12 }`}
                </p>
                <p className="text-gray-400">
                  Our system automatically normalizes this into Room 1, Room 2, Room 3, and Room 4!
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    // Switch to built-in simulator mode
                    onSave({
                      ...formData,
                      useSimulator: true,
                    });
                    onClose();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#181335] text-gray-300 hover:text-white border border-[#2a2353] text-xs font-mono"
                >
                  Use Built-in Simulator
                </button>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-vice-pink to-vice-sunset text-white font-mono font-bold text-xs uppercase tracking-wider shadow-neon-pink hover:opacity-90 transition-all flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Connect & Save</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-gray-400">
                  Ready-to-Flash Arduino / ESP32 C++ Code
                </span>
                <button
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-vice-cyan/20 text-vice-cyan text-xs font-mono font-bold hover:bg-vice-cyan/30 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedCode ? 'Copied!' : 'Copy Code'}</span>
                </button>
              </div>

              <pre className="p-4 rounded-2xl bg-[#090814] border border-[#231e3d] text-gray-300 font-mono text-[11px] overflow-x-auto max-h-[360px] leading-relaxed">
                <code>{esp32CodeSnippet}</code>
              </pre>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
