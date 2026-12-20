# ⚡ Smart Electricity Management System (3D IoT Digital Twin)

![React](https://img.shields.io/badge/React-19.0-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-3D%20WebGL-000000?style=for-the-badge&logo=three.js&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Realtime%20DB-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![ESP32](https://img.shields.io/badge/Hardware-ESP32%20IoT-E7352C?style=for-the-badge&logo=espressif&logoColor=white)

An end-to-end **cyber-physical IoT electricity monitoring and billing platform** combining an **ESP32 + 8-sensor hardware array** (4× AC voltage + 4× AC current sensors) with a **Firebase Realtime Database** pipeline and an interactive **Three.js 3D Digital Twin web dashboard**.

Designed to bridge embedded systems with modern web visualization, the dashboard transforms raw RMS electrical telemetry into real-time 3D spatial lighting, per-room power/cost analytics, predictive monthly billing, and automated energy-saving recommendations.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    A["4x AC Loads (Bulbs A, B, C, D)"] --> B["8x Sensors (4x ZMPT101B Voltage + 4x ACS712 Current)"]
    B --> C["ESP32 Microcontroller (Wi-Fi + 12-bit ADC)"]
    C -->|"JSON Telemetry (1s interval)"| D["Firebase Realtime Database (/power_monitor)"]
    D -->|"WebSocket Stream (onValue)"| E["React + TypeScript Energy Engine"]
    E --> F["Three.js 3D Digital Twin & Raycast UI"]
    E --> G["Billing Engine (INR @ Rs 8/kWh) & AI Tips"]
```

---

## ✨ Key Engineering Features

### 1. Interactive 3D Architectural Digital Twin (`Three.js` + `OrbitControls`)
- **Procedural 3D Isometric House:** Custom-built two-story architectural model with dynamic `PointLight` sources, emissive windows, shadows, and ACES Filmic tone mapping.
- **Direct 3D Raycasting & Smooth Camera Fly-In:** Click directly on any 3D room, bulb, or floating pinpoint badge to trigger smooth linear interpolation (`lerp`) camera transitions into that room.
- **Compact Pinpointed HUD Badges:** In overview mode, minimal floating badges track 3D bulb coordinates in 2D screen space, displaying live **Voltage (V)** and **Current (A)** without obstructing the 3D model.
- **Color-Coded Room Channels:**
  - **Room A** — Electric Blue (`#00B4D8`) | Channels `v1`, `c1`
  - **Room B** — Neon Red (`#FF1E56`) | Channels `v2`, `c2`
  - **Room C** — Radiant Yellow (`#FFD166`) | Channels `v3`, `c3`
  - **Room D** — Emerald Green (`#06D6A0`) | Channels `v4`, `c4`

### 2. Real-Time Telemetry & Connection Health Monitoring
- **Live Firebase Listener:** Subscribes to `/power_monitor` via Firebase Realtime Database WebSockets for sub-second UI updates.
- **Active Packet Heartbeat Indicator:** Displays a pulsing red **`LIVE`** indicator beneath the Firebase badge when telemetry packets are actively arriving, automatically switching to **`NOT CONNECTED`** if the hardware stream goes silent.
- **Mains / Raw Voltage Toggle:** Supports switching between scaled AC Mains RMS (`230V` nominal) and raw ADC sensor pin voltage (`~2.78V`).

### 3. Energy Engine, Predictive Billing & Historical Graphs
- **60 FPS Live AC Waveform Canvas:** HTML5 `<canvas>` sparkline renderer with gradient fill and real-time micro-oscillation.
- **Trapezoidal Energy Integration:** Computes cumulative kilowatt-hours (`kWh`) in real time and persists state across sessions via `localStorage`.
- **Tariff & 30-Day Bill Forecasting:** Calculates running cost at **₹8.00 / unit (kWh)** and projects 30-day monthly bills per room and for the entire household.
- **Algorithmic Energy Auditor:** Automatically detects high-load appliances, standby/phantom draw, and voltage sags/surges (`<205V` or `>245V`), surfacing actionable tips with estimated monthly ₹ savings.
- **CSV Report Export:** One-click export of all 4 rooms' electrical telemetry and billing summaries for reporting and audits.

### 4. Built-In ESP32 Hardware-in-the-Loop Simulator
- Interactive **HW Simulator** dock with per-channel current sliders, bulb relay toggles, global mains voltage slider (`180V–265V`), demonstration presets (*All 4 ON*, *2 ON / 2 OFF*, *Voltage Sag*, *Voltage Surge*, *Jitter*), and a **Clear All Previous Readings (Reset)** control to start fresh from `0.00 kWh`.
- Includes a ready-to-flash **ESP32 Arduino C++ sketch** inside the Firebase Configuration modal.

---

## 🧮 Mathematical Models & Algorithms

| Metric | Formula | Implementation |
| :--- | :--- | :--- |
| **Active Power ($P$)** | $P(t) = V_{\text{RMS}}(t) \times I_{\text{RMS}}(t) \times \cos(\phi)$ | Power factor $\cos(\phi) = 0.96$ for active loads |
| **Apparent Power ($S$)** | $S(t) = V_{\text{RMS}}(t) \times I_{\text{RMS}}(t)$ | Displayed in `VA` inside room diagnostics |
| **Energy ($E$)** | $\Delta E_k = \frac{P_k + P_{k-1}}{2} \times \frac{\Delta t}{3.6 \times 10^6}$ | Trapezoidal Riemann sum integrated over $\Delta t$ |
| **Tariff Cost ($\text{INR}$)** | $\text{Cost} = E_{\text{total}}(\text{kWh}) \times ₹8.00$ | Per-room and aggregated household billing |
| **30-Day Projection** | $\text{Bill}_{\text{proj}} = \left(\frac{P}{1000}\right) \times T_{\text{daily}} \times 30 \times ₹8.00$ | Estimates monthly bill from current load profile |
| **Carbon Footprint** | $\text{CO}_2 = E_{\text{total}}(\text{kWh}) \times 0.82\text{ kg/kWh}$ | Standard grid emission factor |

---

## 📡 Firebase Realtime Database Schema

The dashboard listens to the `/power_monitor` node and normalizes incoming ESP32 JSON payloads:

```json
{
  "v1": 230.5,
  "c1": 0.28,
  "v2": 231.0,
  "c2": 0.44,
  "v3": 229.8,
  "c3": 0.18,
  "v4": 230.2,
  "c4": 0.12
}
```
*(Also supports `i1`–`i4` keys, nested `room1`–`room4` objects, or `voltages`/`currents` arrays.)*

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6
- **3D Graphics:** Three.js (`WebGLRenderer`, `PerspectiveCamera`, `OrbitControls`, `Raycaster`)
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Backend / IoT Sync:** Firebase Realtime Database (`firebase/database`)
- **Hardware:** ESP32, ZMPT101B AC Voltage Sensors, ACS712 Hall-Effect Current Sensors

---

## 🚀 Getting Started Locally

### Prerequisites
- **Node.js** `v18+` (tested on `v24.11.1`)
- **npm** `v9+`

### Installation & Run
```bash
# 1. Clone the repository
git clone https://github.com/shubhdkaushik-dotcom/Smart-Electricity-Management-System.git
cd Smart-Electricity-Management-System

# 2. Install dependencies
npm install

# 3. Start the development server (opens at http://localhost:3000)
npm run dev
```

### Production Build
```bash
npm run build
npm run preview
```

---

## 📂 Project Structure

```text
Smart-Electricity-Management-System/
├── .vscode/
│   └── tasks.json                  # One-key VS Code launch task
├── src/
│   ├── components/
│   │   ├── FirebaseConfigModal.tsx # Firebase credentials UI + ESP32 C++ firmware viewer
│   │   ├── GeneralBilling.tsx      # Household billing matrix, energy tips & CSV export
│   │   ├── HardwareSimulator.tsx   # Interactive 8-channel simulator & reset controls
│   │   ├── House3D.tsx             # Three.js 3D architectural model, raycasting & pin HUD
│   │   ├── LiveWaveformChart.tsx   # 60 FPS HTML5 Canvas AC waveform visualizer
│   │   ├── Navbar.tsx              # Top HUD bar with live telemetry & Firebase heartbeat
│   │   └── RoomDetailView.tsx      # Room slide-over with power, kWh, INR & projections
│   ├── services/
│   │   ├── energyEngine.ts         # Power/energy integration, billing & tips algorithms
│   │   └── firebase.ts             # Firebase RTDB listener & payload normalizer
│   ├── types/
│   │   └── index.ts                # TypeScript interfaces for telemetry & billing
│   ├── App.tsx                     # Root state orchestration & Firebase sync
│   ├── index.css                   # Tailwind & custom neon animations
│   └── main.tsx                    # React entry point
├── index.html
├── package.json
├── start.bat                       # Windows one-click launcher
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 📄 License
This project is open-source and available under the [MIT License](https://opensource.org/licenses/MIT).
