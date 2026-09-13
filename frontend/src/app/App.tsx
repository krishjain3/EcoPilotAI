import { useState, useEffect } from "react";
import API from "../api";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Zap,
  Thermometer,
  Users,
  Wind,
  Lightbulb,
  Leaf,
  Brain,
  BarChart3,
  FileText,
  Settings,
  LayoutDashboard,
  FlaskConical,
  TrendingDown,
  Gauge,
  Building2,
  Activity,
  Server,
} from "lucide-react";
import { motion } from "motion/react";

// ─── Nav items ────────────────────────────────────────────────────────────────
const NAV = [
  { label: "Dashboard", Icon: LayoutDashboard },
  { label: "Simulation", Icon: FlaskConical },
  { label: "AI Decisions", Icon: Brain },
  { label: "Analytics", Icon: BarChart3 },
  { label: "Reports", Icon: FileText },
  { label: "Settings", Icon: Settings },
];

const KPIS = (results: any, recommendations: any) => [
  {
    id: "energy",
    label: "Total Energy",
    value:
      results?.total_energy !== undefined &&
      results?.total_energy !== null
        ? results.total_energy.toString()
        : "--",
    unit: "kWh",
    Icon: Zap,
    trend: "Live",
    trendDir: 0,
    sub: "EnergyPlus",
    col: "#00c4a0",
  },

  {
    id: "saved",
    label: "Energy Saved",
    value: recommendations?.["Estimated Energy Saving"] ?? "--",
    unit: "%",
    Icon: TrendingDown,
    trend: "AI Estimate",
    trendDir: -1,
    sub: "vs. Baseline",
    col: "#22c55e",
  },

  {
    id: "temp",
    label: "Indoor Temp",
    value:
      results?.indoor_temperature !== undefined &&
      results?.indoor_temperature !== null
        ? results.indoor_temperature.toString()
        : "--",
    unit: "°C",
    Icon: Thermometer,
    trend: "Live",
    trendDir: 0,
    sub: recommendations?.["Cooling Setpoint"]
      ? `Setpoint: ${recommendations["Cooling Setpoint"]}`
      : "Setpoint: --",
    col: "#38bdf8",
  },

  {
    id: "pmv",
    label: "Comfort",
    value:
      results?.comfort_status ??
      results?.comfort ??
      "--",
    unit: "",
    Icon: Gauge,
    trend: "Live",
    trendDir: 0,
    sub: "Thermal Status",
    col: "#818cf8",
  },

  {
    id: "occ",
    label: "Peak Zone",
    value:
      results?.peak_zone ??
      "--",
    unit: "",
    Icon: Users,
    trend: "Current",
    trendDir: 0,
    sub: "Highest Cooling Load",
    col: "#a78bfa",
  },

  {
    id: "hvac",
    label: "HVAC Status",
    value: recommendations?.HVAC ?? "--",
    unit: "",
    Icon: Wind,
    trend: "AI Decision",
    trendDir: 0,
    sub: "Optimized",
    col: "#38bdf8",
  },

  {
    id: "light",
    label: "Lighting",
    value: recommendations?.Lighting ?? "--",
    unit: "",
    Icon: Lightbulb,
    trend: "AI Decision",
    trendDir: 0,
    sub: "Optimized",
    col: "#fbbf24",
  },

  {
    id: "co2",
    label: "Reason",
    value: recommendations?.Reason
      ? "Available"
      : "--",
    unit: "",
    Icon: Leaf,
    trend: "AI Analysis",
    trendDir: 0,
    sub: "LLM Generated",
    col: "#34d399",
  },

  {
    id: "energysaved_kwh",
    label: "AI Saving",
    value: recommendations?.["Estimated Energy Saving"] ?? "--",
    unit: "",
    Icon: Zap,
    trend: "Predicted",
    trendDir: -1,
    sub: "Optimization",
    col: "#22c55e",
  },
];

// ─── Glass card component ─────────────────────────────────────────────────────
function GCard({
  children,
  className = "",
  style = {},
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={className}
      style={{
        background: "rgba(8, 20, 50, 0.72)",
        border: "1px solid rgba(0, 196, 160, 0.12)",
        boxShadow:
          "0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        borderRadius: 18,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ─── Chart tooltip ────────────────────────────────────────────────────────────
function CTip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "rgba(3, 10, 24, 0.98)",
        border: "1px solid rgba(0, 196, 160, 0.25)",
        borderRadius: 10,
        padding: "10px 14px",
        fontFamily: "'JetBrains Mono', monospace",
      }}
    >
      <p
        style={{
          color: "#3a5a7a",
          fontSize: 10,
          marginBottom: 6,
          letterSpacing: "0.06em",
        }}
      >
        {label}
      </p>
      {payload.map((p: any) => (
        <p
          key={p.name}
          style={{ color: p.color, fontSize: 11, margin: "2px 0" }}
        >
          <span style={{ color: "#94b4d4" }}>{p.name}: </span>
          {p.value}
        </p>
      ))}
    </div>
  );
}

// ─── Dot indicator ────────────────────────────────────────────────────────────
function PulseDot({ color }: { color: string }) {
  return (
    <span
      style={{
        width: 6,
        height: 6,
        borderRadius: "50%",
        background: color,
        display: "inline-block",
        boxShadow: `0 0 8px ${color}`,
        animation: "epulse 2s ease-in-out infinite",
      }}
    />
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [time, setTime] = useState(new Date());
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [iteration, setIteration] = useState<number | null>(null);
  const [simProg, setSimProg] = useState<number | null>(null);
  const [energySavedPct, setEnergySavedPct] = useState<number | null>(null);

  const [results, setResults] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [runningSimulation, setRunningSimulation] = useState(false);
  const [isApiOnline, setIsApiOnline] = useState<boolean | null>(null);

  // States for time-series charts, ready to consume backend data once provided
  const [energyData, setEnergyData] = useState<any[] | null>(null);
  const [tempData, setTempData] = useState<any[] | null>(null);
  const [cmpData, setCmpData] = useState<any[] | null>(null);
  const [pmvData, setPmvData] = useState<any[] | null>(null);

  // Clock
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    async function loadBackend() {
      try {
        setLoading(true);
        const statusRes = await API.get("/status");
        setIsApiOnline(statusRes.data?.status === "running");

        const res = await API.get("/results");
        setResults(res.data);
        setIteration(res.data.iteration ?? 5);
        setSimProg(res.data.simulation_progress ?? 100);

        const saving = parseFloat(
          (opt.data["Estimated Energy Saving"] || "10%").replace("%", "")
        );

setEnergySavedPct(isNaN(saving) ? 10 : saving);
        if (res.data.indoor_temp_trend) setTempData(res.data.indoor_temp_trend);
        if (res.data.cmp_data) setCmpData(res.data.cmp_data);

        const opt = await API.post("/optimize");
       console.log("🔥 I reached optimize");
        console.log(opt.data);
        setRecommendations(opt.data);

        const energyRes = await API.get("/energy-consumption");
        setEnergyData(energyRes.data);
      } catch (err) {
        console.error("API connection error:", err);
        setIsApiOnline(false);
      } finally {
        setLoading(false);
      }
    }

    loadBackend();

    const interval = setInterval(async () => {
      try {
        const statusRes = await API.get("/status");
        setIsApiOnline(statusRes.data?.status === "running");

        const res = await API.get("/results");
        setResults(res.data);
        setIteration(res.data.iteration ?? 5);
setSimProg(res.data.simulation_progress ?? 100);

const saving = parseFloat(
  (recommendations?.["Estimated Energy Saving"] || "10%").replace("%", "")
);

setEnergySavedPct(isNaN(saving) ? 10 : saving);
        if (res.data.indoor_temp_trend) setTempData(res.data.indoor_temp_trend);
        if (res.data.cmp_data) setCmpData(res.data.cmp_data);

        

        const energyRes = await API.get("/energy-consumption");
        setEnergyData(energyRes.data);
      } catch (err) {
        console.error("Polling error:", err);
        setIsApiOnline(false);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const renderNoData = (title: string = "No time-series data available") => (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: 168,
        color: "#4a6a8a",
        fontSize: 11,
        fontFamily: "JetBrains Mono, monospace",
        border: "1px dashed rgba(0, 196, 160, 0.15)",
        borderRadius: 10,
        background: "rgba(3, 10, 24, 0.2)",
        gap: 6,
      }}
    >
      <BarChart3 size={18} color="rgba(0, 196, 160, 0.4)" />
      <span>{title}</span>
    </div>
  );

  const timeStr = time.toLocaleTimeString("en-US", { hour12: false });
  const dateStr = time.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <>
      <style>{`
        @keyframes epulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.35; }
        }
        * { box-sizing: border-box; }
        html, body, #root { height: 100%; margin: 0; }
        body { font-family: "DM Sans", system-ui, sans-serif; }
        ::-webkit-scrollbar { width: 3px; height: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(0, 196, 160, 0.2); border-radius: 2px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(0, 196, 160, 0.4); }
        button { font-family: inherit; }
      `}</style>

      <div
        style={{
          display: "flex",
          height: "100vh",
          overflow: "hidden",
          background:
            "radial-gradient(ellipse at 20% 10%, #071828 0%, #05101f 45%, #040d1a 100%)",
          color: "#c8dff5",
        }}
      >
        {/* ══ SIDEBAR ══════════════════════════════════════════════════════ */}
        <aside
          style={{
            width: 218,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            borderRight: "1px solid rgba(0, 196, 160, 0.09)",
            background: "rgba(3, 10, 24, 0.88)",
            backdropFilter: "blur(20px)",
            WebkitBackdropFilter: "blur(20px)",
          }}
        >
          {/* Logo */}
          <div
            style={{
              padding: "22px 18px 18px",
              borderBottom: "1px solid rgba(0, 196, 160, 0.07)",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: 10 }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  background:
                    "linear-gradient(135deg, #00c4a0 0%, #0ea5e9 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 16px rgba(0, 196, 160, 0.35)",
                }}
              >
                <Building2 size={18} color="#fff" />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: "Rajdhani, sans-serif",
                    fontWeight: 700,
                    fontSize: 20,
                    letterSpacing: "0.02em",
                    color: "#e2eaf8",
                    lineHeight: 1,
                  }}
                >
                  EcoPilot
                </div>
                <div
                  style={{
                    fontSize: 9,
                    color: "#00c4a0",
                    letterSpacing: "0.22em",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    marginTop: 1,
                  }}
                >
                  AI PLATFORM
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav style={{ flex: 1, padding: "10px 10px" }}>
            <div
              style={{
                fontSize: 9,
                color: "#1e3a5a",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                padding: "8px 10px 4px",
                fontWeight: 600,
              }}
            >
              Main Menu
            </div>
            {NAV.map(({ label, Icon }) => {
              const active = activeNav === label;
              return (
                <button
                  key={label}
                  onClick={() => setActiveNav(label)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 9,
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 10,
                    marginBottom: 1,
                    border: "none",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    background: active
                      ? "rgba(0, 196, 160, 0.1)"
                      : "transparent",
                    color: active ? "#00c4a0" : "#4a6a8a",
                    fontSize: 13,
                    fontWeight: active ? 500 : 400,
                    textAlign: "left",
                    borderLeft: active
                      ? "2px solid #00c4a0"
                      : "2px solid transparent",
                    marginLeft: 0,
                  }}
                >
                  <Icon size={14} />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* System status footer */}
          <div
            style={{
              padding: "14px 16px 18px",
              borderTop: "1px solid rgba(0, 196, 160, 0.07)",
            }}
          >
            <div
              style={{
                fontSize: 9,
                color: "#1e3a5a",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                fontWeight: 600,
                marginBottom: 8,
              }}
            >
              Services
            </div>
            {[
              { label: "EnergyPlus", ok: isApiOnline },
              { label: "LLM Agent", ok: isApiOnline },
            ].map(({ label, ok }) => (
              <div
                key={label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 5,
                }}
              >
                <span style={{ fontSize: 11, color: "#2a4a6a" }}>{label}</span>
                <span
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 10,
                    color: ok === true ? "#00c4a0" : ok === false ? "#ef4444" : "#4a6a8a",
                  }}
                >
                  <PulseDot color={ok === true ? "#00c4a0" : ok === false ? "#ef4444" : "#4a6a8a"} />
                  {ok === true ? "Online" : ok === false ? "Offline" : "Loading..."}
                </span>
              </div>
            ))}
          </div>
        </aside>

        {/* ══ MAIN AREA ════════════════════════════════════════════════════ */}
        <div
          style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}
        >
          {/* ── TOP NAV ─────────────────────────────────────────────────── */}
          <header
            style={{
              flexShrink: 0,
              height: 58,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 24px",
              borderBottom: "1px solid rgba(0, 196, 160, 0.08)",
              background: "rgba(3, 10, 24, 0.7)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              zIndex: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Activity size={13} color="#00c4a0" />
              <span
                style={{
                  fontFamily: "Rajdhani, sans-serif",
                  fontWeight: 600,
                  fontSize: 13,
                  color: "#4a7fa5",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                Smart Building Energy Optimization
              </span>
            </div>

            <div
              style={{ display: "flex", alignItems: "center", gap: 16 }}
            >
              <button
            onClick={async () => {
  try {
    setRunningSimulation(true);

    await API.post("/simulate");

    const res = await API.get("/results");
    setResults(res.data);

    const opt = await API.post("/optimize");
    setRecommendations(opt.data);

    const energyRes = await API.get("/energy-consumption");
    setEnergyData(energyRes.data);
  } catch (err) {
    console.error(err);
  } finally {
    setRunningSimulation(false);
  }
}}
             disabled={runningSimulation}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: runningSimulation ? "#64748b" : "#00c4a0",
              color: "#fff",
              cursor: runningSimulation ? "not-allowed" : "pointer",
              fontWeight: 600,
              fontSize: 12,
            }}
>
  {runningSimulation ? "Running..." : "▶ Run Simulation"}
</button>
              {/* Sim status badge */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 12px",
                  borderRadius: 20,
                  background: isApiOnline === true ? "rgba(0, 196, 160, 0.07)" : isApiOnline === false ? "rgba(239, 68, 68, 0.07)" : "rgba(74, 106, 138, 0.07)",
                  border: isApiOnline === true ? "1px solid rgba(0, 196, 160, 0.2)" : isApiOnline === false ? "1px solid rgba(239, 68, 68, 0.2)" : "1px solid rgba(74, 106, 138, 0.2)",
                }}
              >
                <PulseDot color={isApiOnline === true ? "#00c4a0" : isApiOnline === false ? "#ef4444" : "#4a6a8a"} />
                <span
                  style={{ fontSize: 11.5, color: isApiOnline === true ? "#00c4a0" : isApiOnline === false ? "#ef4444" : "#4a6a8a", fontWeight: 500 }}
                >
                  {isApiOnline === true ? "Simulation Running" : isApiOnline === false ? "Simulation Offline" : "Connecting..."}
                </span>
              </div>

              {/* AI agent badge */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 12px",
                  borderRadius: 20,
                  background: isApiOnline === true ? "rgba(129, 140, 248, 0.07)" : isApiOnline === false ? "rgba(239, 68, 68, 0.07)" : "rgba(74, 106, 138, 0.07)",
                  border: isApiOnline === true ? "1px solid rgba(129, 140, 248, 0.2)" : isApiOnline === false ? "1px solid rgba(239, 68, 68, 0.2)" : "1px solid rgba(74, 106, 138, 0.2)",
                }}
              >
                <Brain size={11} color={isApiOnline === true ? "#818cf8" : isApiOnline === false ? "#ef4444" : "#4a6a8a"} />
                <span
                  style={{ fontSize: 11.5, color: isApiOnline === true ? "#818cf8" : isApiOnline === false ? "#ef4444" : "#4a6a8a", fontWeight: 500 }}
                >
                  {isApiOnline === true ? "AI Agent Active" : isApiOnline === false ? "AI Agent Offline" : "Connecting..."}
                </span>
              </div>

              {/* Clock */}
              <div
                style={{
                  fontFamily: "JetBrains Mono, monospace",
                  fontSize: 12,
                  color: "#3a5a7a",
                  letterSpacing: "0.04em",
                }}
              >
                <span style={{ color: "#2a4a6a", marginRight: 6 }}>
                  {dateStr}
                </span>
                <span style={{ color: "#5a8aaa" }}>{timeStr}</span>
              </div>
            </div>
          </header>

          {/* ── SCROLLABLE CONTENT ──────────────────────────────────────── */}
          <main style={{ flex: 1, overflowY: "auto", padding: "20px 22px 0" }}>
            {/* Page heading */}
            <div
              style={{
                marginBottom: 18,
                display: "flex",
                alignItems: "baseline",
                gap: 12,
              }}
            >
              <h1
                style={{
                  fontFamily: "Rajdhani, sans-serif",
                  fontWeight: 700,
                  fontSize: 24,
                  color: "#e2eaf8",
                  letterSpacing: "0.02em",
                  margin: 0,
                }}
              >
                Dashboard
              </h1>
              <span style={{ fontSize: 12, color: "#2a4a6a" }}>
                Block-C Office Tower · All Zones · Today
              </span>
            </div>

            {/* ── KPI GRID ──────────────────────────────────────────────── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(9, 1fr)",
                gap: 12,
                marginBottom: 18,
              }}
            >
              {KPIS(results, recommendations).map((k, i) =>  (
                <motion.div
                  key={k.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.055, duration: 0.38, ease: "easeOut" }}
                >
                  <GCard
                    style={{
                      padding: "14px 14px 12px",
                      cursor: "default",
                      transition: "border-color 0.2s",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 10,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 9.5,
                          color: "#3a5a7a",
                          fontWeight: 500,
                          letterSpacing: "0.06em",
                          textTransform: "uppercase",
                        }}
                      >
                        {k.label}
                      </span>
                      <div
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 7,
                          background: `${k.col}18`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <k.Icon size={13} color={k.col} />
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        gap: 3,
                        marginBottom: 5,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "Rajdhani, sans-serif",
                          fontWeight: 700,
                          fontSize: k.value.length > 4 ? 17 : 22,
                          color: "#e2eaf8",
                          letterSpacing: "-0.01em",
                          lineHeight: 1,
                        }}
                      >
                        {k.value}
                      </span>
                      {k.unit && k.value !== "Data unavailable" && (
                        <span
                          style={{
                            fontSize: 10,
                            color: "#3a5a7a",
                            fontWeight: 400,
                          }}
                        >
                          {k.unit}
                        </span>
                      )}
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <span style={{ fontSize: 9.5, color: "#1e3a5a" }}>
                        {k.sub}
                      </span>
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 500,
                          color:
                            k.trendDir > 0
                              ? "#22c55e"
                              : k.trendDir < 0
                              ? "#00c4a0"
                              : "#3a5a7a",
                        }}
                      >
                        {k.trend}
                      </span>
                    </div>
                  </GCard>
                </motion.div>
              ))}
            </div>

            {/* ── CHARTS 2×2 ────────────────────────────────────────────── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 14,
                marginBottom: 18,
              }}
            >
              {/* Energy Consumption */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.4 }}
              >
                <GCard style={{ padding: "18px 18px 14px" }}>
                  <div style={{ marginBottom: 14 }}>
                    <p
                      style={{
                        fontFamily: "Rajdhani, sans-serif",
                        fontWeight: 600,
                        fontSize: 14,
                        color: "#c8dff5",
                        margin: 0,
                        letterSpacing: "0.02em",
                      }}
                    >
                      Energy Consumption Over Time
                    </p>
                    <p
                      style={{
                        fontSize: 11,
                        color: "#2a4a6a",
                        margin: "3px 0 0",
                      }}
                    >
                      AI Optimized vs. Baseline (kWh)
                    </p>
                  </div>
                  {energyData && energyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={168}>
                      <LineChart
                        data={energyData}
                        margin={{ top: 4, right: 4, bottom: 0, left: -16 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(0,196,160,0.05)"
                        />
                        <XAxis
                          dataKey="t"
                          tick={{
                            fill: "#1e3a5a",
                            fontSize: 8.5,
                            fontFamily: "JetBrains Mono",
                          }}
                          tickLine={false}
                          axisLine={false}
                          interval={5}
                        />
                        <YAxis
                          tick={{
                            fill: "#1e3a5a",
                            fontSize: 8.5,
                            fontFamily: "JetBrains Mono",
                          }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip content={<CTip />} />
                        <Line
                          type="monotone"
                          dataKey="AI"
                          stroke="#00c4a0"
                          strokeWidth={2}
                          dot={false}
                          strokeLinecap="round"
                        />
                        <Line
                          type="monotone"
                          dataKey="Baseline"
                          stroke="#2a4a6a"
                          strokeWidth={1.5}
                          dot={false}
                          strokeDasharray="5 3"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    renderNoData("No energy consumption data available")
                  )}
                  <div
                    style={{ display: "flex", gap: 14, marginTop: 8 }}
                  >
                    {[
                      { color: "#00c4a0", label: "AI Optimized", dash: false },
                      { color: "#2a4a6a", label: "Baseline", dash: true },
                    ].map(({ color, label, dash }) => (
                      <span
                        key={label}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: 10,
                          color: "#2a4a6a",
                        }}
                      >
                        <span
                          style={{
                            width: 18,
                            height: 2,
                            background: color,
                            display: "inline-block",
                            borderRadius: 1,
                            opacity: dash ? 0.7 : 1,
                          }}
                        />{" "}
                        {label}
                      </span>
                    ))}
                  </div>
                </GCard>
              </motion.div>

              {/* Indoor Temperature Trend */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.58, duration: 0.4 }}
              >
                <GCard style={{ padding: "18px 18px 14px" }}>
                  <div style={{ marginBottom: 14 }}>
                    <p
                      style={{
                        fontFamily: "Rajdhani, sans-serif",
                        fontWeight: 600,
                        fontSize: 14,
                        color: "#c8dff5",
                        margin: 0,
                        letterSpacing: "0.02em",
                      }}
                    >
                      Indoor Temperature Trend
                    </p>
                    <p
                      style={{
                        fontSize: 11,
                        color: "#2a4a6a",
                        margin: "3px 0 0",
                      }}
                    >
                      Zone average vs. setpoint (°C)
                    </p>
                  </div>
                  {tempData && tempData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={168}>
                      <LineChart
                        data={tempData}
                        margin={{ top: 4, right: 4, bottom: 0, left: -16 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(56,189,248,0.05)"
                        />
                        <XAxis
                          dataKey="t"
                          tick={{
                            fill: "#1e3a5a",
                            fontSize: 8.5,
                            fontFamily: "JetBrains Mono",
                          }}
                          tickLine={false}
                          axisLine={false}
                          interval={5}
                        />
                        <YAxis
                          tick={{
                            fill: "#1e3a5a",
                            fontSize: 8.5,
                            fontFamily: "JetBrains Mono",
                          }}
                          tickLine={false}
                          axisLine={false}
                          domain={["auto", "auto"]}
                        />
                        <Tooltip content={<CTip />} />
                        <Line
                          type="monotone"
                          dataKey="Indoor"
                          stroke="#38bdf8"
                          strokeWidth={2}
                          dot={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="Setpoint"
                          stroke="#818cf8"
                          strokeWidth={1.5}
                          dot={false}
                          strokeDasharray="4 2"
                        />
                        <Line
                          type="monotone"
                          dataKey="Outdoor"
                          stroke="#f97316"
                          strokeWidth={1.5}
                          dot={false}
                          opacity={0.55}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    renderNoData("No indoor temperature trend data available")
                  )}
                  <div
                    style={{ display: "flex", gap: 14, marginTop: 8 }}
                  >
                    {[
                      ["#38bdf8", "Indoor"],
                      ["#818cf8", "Setpoint (Data unavailable)"],
                      ["#f97316", "Outdoor (Data unavailable)"],
                    ].map(([col, label]) => (
                      <span
                        key={label}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: 10,
                          color: "#2a4a6a",
                        }}
                      >
                        <span
                          style={{
                            width: 14,
                            height: 2,
                            background: col,
                            display: "inline-block",
                            borderRadius: 1,
                          }}
                        />{" "}
                        {label}
                      </span>
                    ))}
                  </div>
                </GCard>
              </motion.div>

              {/* Baseline vs AI Optimized Bar */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.66, duration: 0.4 }}
              >
                <GCard style={{ padding: "18px 18px 14px" }}>
                  <div style={{ marginBottom: 14 }}>
                    <p
                      style={{
                        fontFamily: "Rajdhani, sans-serif",
                        fontWeight: 600,
                        fontSize: 14,
                        color: "#c8dff5",
                        margin: 0,
                        letterSpacing: "0.02em",
                      }}
                    >
                      Baseline vs AI Optimized Energy
                    </p>
                    <p
                      style={{
                        fontSize: 11,
                        color: "#2a4a6a",
                        margin: "3px 0 0",
                      }}
                    >
                      Comparison by 4-hour block (kWh)
                    </p>
                  </div>
                  {cmpData && cmpData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={168}>
                      <BarChart
                        data={cmpData}
                        margin={{ top: 4, right: 4, bottom: 0, left: -16 }}
                        barGap={3}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(0,196,160,0.05)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="p"
                          tick={{
                            fill: "#1e3a5a",
                            fontSize: 8.5,
                            fontFamily: "JetBrains Mono",
                          }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          tick={{
                            fill: "#1e3a5a",
                            fontSize: 8.5,
                            fontFamily: "JetBrains Mono",
                          }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip content={<CTip />} />
                        <Bar
                          dataKey="Baseline"
                          fill="#0d2a4a"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={28}
                        />
                        <Bar
                          dataKey="AI Opt."
                          fill="#00c4a0"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={28}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    renderNoData("No block comparison data available")
                  )}
                  <div
                    style={{ display: "flex", gap: 14, marginTop: 8 }}
                  >
                    {[
                      { col: "#0d2a4a", label: "Baseline" },
                      { col: "#00c4a0", label: "AI Optimized (Data unavailable)" },
                    ].map(({ col, label }) => (
                      <span
                        key={label}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: 10,
                          color: "#2a4a6a",
                        }}
                      >
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            background: col,
                            display: "inline-block",
                            borderRadius: 2,
                          }}
                        />{" "}
                        {label}
                      </span>
                    ))}
                  </div>
                </GCard>
              </motion.div>

              {/* PMV Thermal Comfort Trend */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.74, duration: 0.4 }}
              >
                <GCard style={{ padding: "18px 18px 14px" }}>
                  <div style={{ marginBottom: 14 }}>
                    <p
                      style={{
                        fontFamily: "Rajdhani, sans-serif",
                        fontWeight: 600,
                        fontSize: 14,
                        color: "#c8dff5",
                        margin: 0,
                        letterSpacing: "0.02em",
                      }}
                    >
                      PMV (Thermal Comfort) Trend
                    </p>
                    <p
                      style={{
                        fontSize: 11,
                        color: "#2a4a6a",
                        margin: "3px 0 0",
                      }}
                    >
                      Predicted Mean Vote · comfort zone ±0.5
                    </p>
                  </div>
                  {pmvData && pmvData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={168}>
                      <LineChart
                        data={pmvData}
                        margin={{ top: 4, right: 4, bottom: 0, left: -16 }}
                      >
                        <defs>
                          <linearGradient id="pmvZone" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#818cf8" stopOpacity={0.12} />
                            <stop offset="100%" stopColor="#818cf8" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="rgba(129,140,248,0.06)"
                        />
                        <XAxis
                          dataKey="t"
                          tick={{
                            fill: "#1e3a5a",
                            fontSize: 8.5,
                            fontFamily: "JetBrains Mono",
                          }}
                          tickLine={false}
                          axisLine={false}
                          interval={5}
                        />
                        <YAxis
                          tick={{
                            fill: "#1e3a5a",
                            fontSize: 8.5,
                            fontFamily: "JetBrains Mono",
                          }}
                          tickLine={false}
                          axisLine={false}
                          domain={[-1, 1]}
                          tickCount={5}
                        />
                        <Tooltip content={<CTip />} />
                        <Line
                          type="monotone"
                          dataKey="Upper Limit"
                          stroke="#f97316"
                          strokeWidth={1}
                          dot={false}
                          strokeDasharray="4 3"
                          opacity={0.5}
                        />
                        <Line
                          type="monotone"
                          dataKey="Lower Limit"
                          stroke="#f97316"
                          strokeWidth={1}
                          dot={false}
                          strokeDasharray="4 3"
                          opacity={0.5}
                        />
                        <Line
                          type="monotone"
                          dataKey="PMV"
                          stroke="#818cf8"
                          strokeWidth={2}
                          dot={false}
                          strokeLinecap="round"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    renderNoData("Data unavailable: PMV comfort metrics require Fanger PMV simulation variables.")
                  )}
                  <div style={{ display: "flex", gap: 14, marginTop: 8 }}>
                    {[
                      { col: "#818cf8", label: "PMV Index (Data unavailable)", dash: false },
                      { col: "#f97316", label: "Comfort Limits (±0.5) (Data unavailable)", dash: true },
                    ].map(({ col, label, dash }) => (
                      <span
                        key={label}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: 10,
                          color: "#2a4a6a",
                        }}
                      >
                        <span
                          style={{
                            width: 16,
                            height: 2,
                            background: col,
                            display: "inline-block",
                            borderRadius: 1,
                            opacity: dash ? 0.6 : 1,
                          }}
                        />{" "}
                        {label}
                      </span>
                    ))}
                  </div>
                </GCard>
              </motion.div>
            </div>

            {/* ── AI PANEL + SIM STATUS ─────────────────────────────────── */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 340px",
                gap: 14,
                marginBottom: 18,
              }}
            >
              {/* AI Recommendation Panel */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.85, duration: 0.4 }}
              >
                <GCard style={{ padding: "18px" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: 20,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Brain size={15} color="#818cf8" />
                      <span
                        style={{
                          fontFamily: "Rajdhani, sans-serif",
                          fontWeight: 600,
                          fontSize: 14,
                          color: "#c8dff5",
                          letterSpacing: "0.02em",
                        }}
                      >
                        AI Recommendation
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "3px 10px",
                        borderRadius: 12,
                        background: "rgba(129, 140, 248, 0.08)",
                        border: "1px solid rgba(129, 140, 248, 0.18)",
                      }}
                    >
                      <PulseDot color={isApiOnline ? "#818cf8" : "#ef4444"} />
                      <span
                        style={{
                          fontFamily: "JetBrains Mono, monospace",
                          fontSize: 10,
                          color: isApiOnline ? "#818cf8" : "#ef4444",
                        }}
                      >
                        STEP {iteration !== null ? iteration : "--"} / 1000
                      </span>
                    </div>
                  </div>

                  {/* Setpoint rows */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: 12,
                      marginBottom: 20,
                    }}
                  >
                    {[
  {
    label: "Cooling Setpoint",
    value: recommendations?.["Cooling Setpoint"] ?? "--",
    col: "#38bdf8",
    Icon: Thermometer,
  },
  {
    label: "HVAC",
    value: recommendations?.HVAC ?? "--",
    col: "#22c55e",
    Icon: Wind,
  },
  {
    label: "Lighting",
    value: recommendations?.Lighting ?? "--",
    col: "#fbbf24",
    Icon: Lightbulb,
  },
  {
    label: "Energy Saving",
    value: recommendations?.["Estimated Energy Saving"] ?? "--",
    col: "#00c4a0",
    Icon: TrendingDown,
  },
].map(({ label, value, col, Icon }) => (
                      <div
                        key={label}
                        style={{
                          padding: "14px 16px",
                          borderRadius: 12,
                          background: `${col}0d`,
                          border: `1px solid ${col}28`,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                          <Icon size={12} color={col} />
                          <span style={{ fontSize: 10, color: "#3a5a7a", letterSpacing: "0.05em", textTransform: "uppercase", fontWeight: 500 }}>
                            {label}
                          </span>
                        </div>
                        <span
                          style={{
                            fontFamily: "Rajdhani, sans-serif",
                            fontWeight: 700,
                            fontSize: 28,
                            color: col,
                            letterSpacing: "-0.01em",
                            lineHeight: 1,
                            textShadow: `0 0 16px ${col}55`,
                          }}
                        >
                          {value}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Reason block */}
                  <div
                    style={{
                      padding: "14px 16px",
                      borderRadius: 12,
                      background: "rgba(129, 140, 248, 0.05)",
                      border: "1px solid rgba(129, 140, 248, 0.12)",
                    }}
                  >
                    <span
                      style={{
                        fontSize: 10,
                        color: "#818cf8",
                        fontWeight: 600,
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                        display: "block",
                        marginBottom: 8,
                      }}
                    >
                      Reason
                    </span>
                    <p
                      style={{
                        fontSize: 12.5,
                        color: "#7ab0d0",
                        lineHeight: 1.65,
                        margin: 0,
                      }}
                    >
                      {
                        loading
                        ? "Generating recommendations..."
                        : recommendations?.Reason
                        ? recommendations.Reason
                        : "No recommendation data available."
                      }
                    </p>
                  </div>
                </GCard>
              </motion.div>

              {/* Simulation Status */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.92, duration: 0.4 }}
              >
                <GCard style={{ padding: "18px", height: "100%" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 22,
                    }}
                  >
                    <Server size={14} color="#00c4a0" />
                    <span
                      style={{
                        fontFamily: "Rajdhani, sans-serif",
                        fontWeight: 600,
                        fontSize: 14,
                        color: "#c8dff5",
                        letterSpacing: "0.02em",
                      }}
                    >
                      Simulation Status
                    </span>
                  </div>

                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 20 }}
                  >
                    {/* Current Iteration */}
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 10,
                            color: "#2a4a6a",
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            fontWeight: 600,
                          }}
                        >
                          Current Iteration
                        </span>
                        <span
                          style={{
                            fontFamily: "JetBrains Mono, monospace",
                            fontSize: 11,
                            color: isApiOnline ? "#00c4a0" : "#ef4444",
                            fontWeight: 500,
                          }}
                        >
                          {iteration !== null ? `${iteration} / 1000` : "--"}
                        </span>
                      </div>
                      <div
                        style={{
                          height: 5,
                          background: "rgba(0,196,160,0.08)",
                          borderRadius: 3,
                          overflow: "hidden",
                        }}
                      >
                        <motion.div
                          style={{
                            height: "100%",
                            background:
                              "linear-gradient(90deg, #00c4a0 0%, #38bdf8 100%)",
                            borderRadius: 3,
                            boxShadow: "0 0 8px rgba(0, 196, 160, 0.4)",
                          }}
                          animate={{ width: iteration !== null ? `${(iteration / 1000) * 100}%` : "0%" }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                        />
                      </div>
                    </div>

                    {/* Simulation Progress */}
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 10,
                            color: "#2a4a6a",
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            fontWeight: 600,
                          }}
                        >
                          Simulation Progress
                        </span>
                        <span
                          style={{
                            fontFamily: "JetBrains Mono, monospace",
                            fontSize: 11,
                            color: isApiOnline ? "#38bdf8" : "#ef4444",
                            fontWeight: 500,
                          }}
                        >
                          {simProg !== null ? `${simProg.toFixed(1)}%` : "--"}
                        </span>
                      </div>
                      <div
                        style={{
                          height: 5,
                          background: "rgba(56,189,248,0.08)",
                          borderRadius: 3,
                          overflow: "hidden",
                        }}
                      >
                        <motion.div
                          style={{
                            height: "100%",
                            background:
                              "linear-gradient(90deg, #38bdf8 0%, #818cf8 100%)",
                            borderRadius: 3,
                            boxShadow: "0 0 8px rgba(56, 189, 248, 0.35)",
                          }}
                          animate={{ width: simProg !== null ? `${simProg}%` : "0%" }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                        />
                      </div>
                    </div>

                    {/* Total Energy Saved (%) */}
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "baseline",
                          marginBottom: 8,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 10,
                            color: "#2a4a6a",
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                            fontWeight: 600,
                          }}
                        >
                          Total Energy Saved
                        </span>
                        <span style={{ fontSize: 10, color: "#22c55e" }}>
                          vs. Baseline
                        </span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "baseline",
                          gap: 4,
                          marginBottom: 8,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "Rajdhani, sans-serif",
                            fontWeight: 700,
                            fontSize: 34,
                            color: "#22c55e",
                            letterSpacing: "-0.02em",
                            lineHeight: 1,
                            textShadow: "0 0 20px rgba(34, 197, 94, 0.35)",
                          }}
                        >
                          {energySavedPct !== null ? energySavedPct.toFixed(1) : "--"}
                        </span>
                        <span style={{ fontSize: 14, color: "#22c55e", fontWeight: 500 }}>%</span>
                      </div>
                      <div style={{ display: "flex", gap: 3 }}>
                        {Array.from({ length: 10 }).map((_, i) => (
                          <div
                            key={i}
                            style={{
                              flex: 1,
                              height: 4,
                              borderRadius: 2,
                              background:
                                energySavedPct !== null && i < Math.round((energySavedPct / 35) * 10)
                                  ? "#22c55e"
                                  : "rgba(34,197,94,0.08)",
                              transition: "background 0.4s",
                              boxShadow:
                                energySavedPct !== null && i < Math.round((energySavedPct / 35) * 10)
                                  ? "0 0 6px rgba(34,197,94,0.3)"
                                  : "none",
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* System Health */}
                    <div
                      style={{
                        padding: "12px 14px",
                        borderRadius: 12,
                        background: isApiOnline === true ? "rgba(34,197,94,0.05)" : "rgba(239,68,68,0.05)",
                        border: isApiOnline === true ? "1px solid rgba(34,197,94,0.12)" : "1px solid rgba(239,68,68,0.12)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          marginBottom: 10,
                        }}
                      >
                        <Activity size={11} color={isApiOnline === true ? "#22c55e" : "#ef4444"} />
                        <span
                          style={{
                            fontSize: 9.5,
                            color: isApiOnline === true ? "#22c55e" : "#ef4444",
                            fontWeight: 600,
                            letterSpacing: "0.1em",
                            textTransform: "uppercase",
                          }}
                        >
                          System Health
                        </span>
                      </div>
                      {[
                        "EnergyPlus Sim",
                        "LLM Inference",
                        "Sensor Network",
                        "Data Pipeline",
                      ].map((label) => (
                        <div
                          key={label}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 5,
                          }}
                        >
                          <span
                            style={{ fontSize: 10.5, color: isApiOnline === true ? "#2a5a3a" : "#6a2a2a" }}
                          >
                            {label}
                          </span>
                          <span
                            style={{
                              fontSize: 9.5,
                              color: isApiOnline === true ? "#22c55e" : isApiOnline === false ? "#ef4444" : "#4a6a8a",
                              display: "flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <span
                              style={{
                                width: 4,
                                height: 4,
                                borderRadius: "50%",
                                background: isApiOnline === true ? "#22c55e" : isApiOnline === false ? "#ef4444" : "#4a6a8a",
                                display: "inline-block",
                              }}
                            />
                            {isApiOnline === true ? "Nominal" : isApiOnline === false ? "Offline" : "Loading..."}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </GCard>
              </motion.div>
            </div>

            {/* ── FOOTER ────────────────────────────────────────────────── */}
            <footer
              style={{
                borderTop: "1px solid rgba(0, 196, 160, 0.06)",
                padding: "14px 0 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              }}
            >
              <Building2 size={11} color="#1e3a5a" />
              <p
                style={{
                  fontSize: 10.5,
                  color: "#1e3a5a",
                  letterSpacing: "0.04em",
                  margin: 0,
                  fontFamily: "JetBrains Mono, monospace",
                }}
              >
                EcoPilot AI · Autonomous Closed-Loop Smart Building Optimization
                using EnergyPlus and Open Source LLM
              </p>
            </footer>
          </main>
        </div>
      </div>
    </>
  );
}
