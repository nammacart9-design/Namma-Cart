import React, { useState } from "react";
import { User, Sale, Team } from "../types";
import {
  KPI,
  Card,
  SecHead,
  RingGauge,
  PBar,
  Btn,
  CallBtn,
  Badge,
  Av,
  GOLD,
  GOLDP,
  GOLDL,
  BLACK,
  GRAY,
  GREEN,
  RED,
  BLUE,
  PURPLE,
} from "./UI";
import { SalesTable } from "./SalesTable";
import { AddSaleModal } from "./AddSaleModal";
import { DailyTargetLedger } from "./DailyTargetLedger";
import { fmt, fmtF, pct, doDownloadCSV, getRelativeDates, doPrint } from "../utils";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { INIT_TEAMS } from "../data";

interface AdminDashboardProps {
  cu: User;
  sales: Sale[];
  users: User[];
  onAdd: (sale: Sale) => void;
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
  teams?: Team[];
}

export function AdminDashboard({ cu, sales, users, onAdd, setSales, teams }: AdminDashboardProps) {
  const [addOpen, setAddOpen] = useState(false);
  const { TODAY, WEEK_START, MONTH_START } = getRelativeDates();

  const activeTeams = teams || INIT_TEAMS;

  // Global benchmarks matching rule: daily * 5 = weekly, daily * 26 = monthly
  const GDAILY = Number(localStorage.getItem("nammacart_global_target_d") || "435000");
  const GWEEKLY = GDAILY * 5;
  const GMONTHLY = GDAILY * 26;

  const allFOs = users.filter((u) => u.role === "FO");

  const todayS = sales.filter((s) => s.date === TODAY);
  const weekS = sales.filter((s) => s.date >= WEEK_START);
  const monthS = sales.filter((s) => s.date >= MONTH_START);

  const todayV = todayS.reduce((acc, s) => acc + s.invoiceValue, 0);
  const weekV = weekS.reduce((acc, s) => acc + s.invoiceValue, 0);
  const monthV = monthS.reduce((acc, s) => acc + s.invoiceValue, 0);

  // Month-end sales forecasting calculation
  const now = new Date();
  const currentDayOf = now.getDate();
  const totalDaysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  
  // Calculate exact fractional days elapsed so far in the current month
  const hoursElapsed = now.getHours() + now.getMinutes() / 60;
  const fractionalDaysElapsed = Math.max(0.1, (currentDayOf - 1) + (hoursElapsed / 24));
  
  // Current calendar month raw run rate
  const rawDailyRunRate = monthV / fractionalDaysElapsed;

  // Calculate rolling 30-day run rate for stability
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoStr = thirtyDaysAgo.getFullYear() + "-" + 
    String(thirtyDaysAgo.getMonth() + 1).padStart(2, "0") + "-" + 
    String(thirtyDaysAgo.getDate()).padStart(2, "0");
  
  const last30DaysSales = sales.filter((s) => s.date >= thirtyDaysAgoStr);
  const rolling30DayV = last30DaysSales.reduce((acc, s) => acc + s.invoiceValue, 0);
  const rollingDailyRunRate = rolling30DayV / 30;

  // Blend run rate: if we are in the first 3 days of the month, blend with rolling 30-day to prevent wild swings
  let dailyRunRate = rawDailyRunRate;
  if (currentDayOf <= 3) {
    const currentMonthWeight = Math.min(1, fractionalDaysElapsed / 3);
    dailyRunRate = (rawDailyRunRate * currentMonthWeight) + (rollingDailyRunRate * (1 - currentMonthWeight));
  }

  const forecastedMonthV = Math.round(dailyRunRate * totalDaysInMonth);
  const forecastedPct = GMONTHLY ? Number(((forecastedMonthV / GMONTHLY) * 100).toFixed(1)) : 0;

  // 7-day sales
  const week7 = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (6 - i));

    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const r = String(dt.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${r}`;

    const val = sales.filter((s) => s.date === dateStr).reduce((acc, s) => acc + s.invoiceValue, 0);
    const label = `${dt.getDate()}/${dt.getMonth() + 1}`;
    return { date: label, value: val };
  });

  // Roll-up monthly revenue of the last 6 months
  const month6List = Array.from({ length: 6 }, (_, i) => {
    const dt = new Date();
    dt.setMonth(dt.getMonth() - i);
    const yr = dt.getFullYear();
    const mn = String(dt.getMonth() + 1).padStart(2, "0");
    const prefix = `${yr}-${mn}`;

    const val = sales.filter((s) => s.date.startsWith(prefix)).reduce((acc, s) => acc + s.invoiceValue, 0);
    const label = dt.toLocaleString("en-IN", { month: "short" });
    return { month: label, value: val, target: Math.round(GMONTHLY / 6) };
  }).reverse();

  // Region distribution stats
  const teamStats = activeTeams.map((t) => {
    const ts = todayS.filter((s) => s.teamName === t.name);
    return {
      ...t,
      todayV: ts.reduce((acc, s) => acc + s.invoiceValue, 0),
      orders: ts.length,
    };
  });

  // Gamified Leaderboard rankings
  const leaderboard = allFOs
    .map((fo) => {
      const fs = todayS.filter((s) => s.userId === fo.id);
      const val = fs.reduce((acc, s) => acc + s.invoiceValue, 0);
      const pctValue = Number(pct(val, fo.target.daily));
      return {
        ...fo,
        achievement: val,
        pctVal: pctValue,
        orders: fs.length,
      };
    })
    .sort((a, b) => b.pctVal - a.pctVal);

  const pieData = activeTeams.map((t) => ({
    name: t.name.replace(" Bangalore", ""),
    value: todayS.filter((s) => s.teamName === t.name).reduce((acc, s) => acc + s.invoiceValue, 0),
  }));

  const COLORS = [GOLD, BLUE, GREEN, PURPLE];

  const handleDownloadLeaderboard = () => {
    const data = leaderboard.map((f, i) => ({
      Rank: i + 1,
      Name: f.name,
      Team: f.team,
      TodayValue: f.achievement,
      DailyTarget: f.target.daily,
      Percentage: f.pctVal + "%",
      OrdersCount: f.orders,
    }));
    doDownloadCSV(data, "salesperson_leaderboard_today.csv");
  };

  const handleEdit = (updated: Sale) => {
    setSales((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDelete = (deleted: Sale) => {
    setSales((prev) => prev.filter((s) => s.id !== deleted.id));
  };

  return (
    <div>
      {/* Premium Admin Header Banner */}
      <div
        style={{
          background: `linear-gradient(135deg, ${BLACK} 0%, #111 100%)`,
          borderRadius: 22,
          padding: "22px 26px",
          marginBottom: 22,
          position: "relative",
          overflow: "hidden",
          boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
        }}
      >
        <div style={{ position: "absolute", top: -40, right: -40, width: 200, height: 200, background: `${GOLD}12`, borderRadius: "50%" }} />
        <div style={{ position: "relative" }}>
          <div style={{ fontSize: 12, color: `${GOLD}cc`, fontWeight: 700 }}>🏆 System Administrator Overview command Console</div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#fff", marginTop: 4 }}>Company Consolidated Analytics</div>
          <div style={{ display: "flex", gap: 12, marginTop: 18, flexWrap: "wrap" }}>
            {[
              { label: "Daily Target Hit", value: `${pct(todayV, GDAILY)}%`, bg: `${GOLD}22`, bc: `${GOLD}44`, fc: GOLD },
              { label: "Active Employees", value: users.filter((u) => u.status === "Active").length, bg: `${BLUE}22`, bc: `${BLUE}44`, fc: BLUE },
              { label: "Booked Orders Today", value: todayS.length, bg: `${GREEN}22`, bc: `${GREEN}44`, fc: GREEN },
              { label: "Cumulative Booked", value: fmt(todayV), bg: `${PURPLE}22`, bc: `${PURPLE}44`, fc: PURPLE },
            ].map((b) => (
              <div
                key={b.label}
                style={{
                  background: b.bg,
                  border: `1px solid ${b.bc}`,
                  borderRadius: 12,
                  padding: "10px 18px",
                  textAlign: "center",
                  minWidth: 120,
                  flex: "1 1 auto",
                }}
              >
                <div style={{ color: b.fc, fontSize: 20, fontWeight: 900 }}>{b.value}</div>
                <div style={{ color: "#9ca3af", fontSize: 10, marginTop: 2 }}>{b.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Primary Target vs Achieved Live Ledger (Daily in Rs) */}
      <DailyTargetLedger cu={cu} sales={sales} users={users} teams={teams || activeTeams} />

      {/* Business KPIs grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 20 }}>
        <KPI label="Global Daily Target" value={fmt(GDAILY)} icon="🎯" />
        <KPI label="Global Today Bookings" value={fmt(todayV)} color={GREEN} icon="✅" sub={`${todayS.length} placements`} />
        <KPI label="Daily Remaining Needed" value={fmt(Math.max(GDAILY - todayV, 0))} color={RED} icon="⏳" />
        <KPI label="Daily Percentage" value={`${pct(todayV, GDAILY)}%`} icon="📊" />
        <KPI label="Weekly Target" value={fmt(GWEEKLY)} icon="🗓️" />
        <KPI label="Weekly Achievements" value={fmt(weekV)} color={PURPLE} icon="📅" sub={`${weekS.length} bookings`} />
        <KPI label="Monthly Target" value={fmt(GMONTHLY)} icon="🏛️" />
        <KPI label="Monthly Achievements" value={fmt(monthV)} color={BLUE} icon="📈" sub={`${monthS.length} bookings`} />
      </div>

      {/* Primary Analytics Charts Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, marginBottom: 16 }}>
        <Card gold>
          <SecHead title="Company Run-Rate & Forecast" />
          <div style={{ display: "flex", justifyContent: "space-around", alignItems: "center", marginBottom: 14 }}>
            <RingGauge value={todayV} max={GDAILY} label="Today Performance" size={120} />
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 24, fontWeight: 900, color: forecastedPct < 75 ? RED : GREEN }}>
                {forecastedPct}%
              </div>
              <div style={{ fontSize: 9, color: GRAY, textTransform: "uppercase", fontWeight: 700 }}>Month End Est.</div>
              <div style={{ fontSize: 10, color: forecastedPct < 75 ? RED : GREEN, fontWeight: 700, marginTop: 2 }}>
                {forecastedPct < 75 ? "🔴 Danger (<75%)" : "🟢 Satisfactory"}
              </div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: GRAY, marginBottom: 3 }}>
                <span>Weekly progress: {pct(weekV, GWEEKLY)}%</span>
                <span>{fmt(weekV)} / {fmt(GWEEKLY)}</span>
              </div>
              <PBar value={weekV} max={GWEEKLY} color={PURPLE} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: GRAY, marginBottom: 3 }}>
                <span>Monthly progress: {pct(monthV, GMONTHLY)}%</span>
                <span>{fmt(monthV)} / {fmt(GMONTHLY)}</span>
              </div>
              <PBar value={monthV} max={GMONTHLY} color={BLUE} />
            </div>
            <div style={{ borderTop: "1px dashed rgba(197, 155, 39, 0.2)", paddingTop: 8, marginTop: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: GRAY, marginBottom: 3 }}>
                <span style={{ fontWeight: 800, color: forecastedPct < 75 ? RED : BLACK }}>
                  🔮 Trajectory Forecast {forecastedPct < 75 ? "(encouragement needed)" : "(excellent speed)"}:
                </span>
                <span style={{ fontWeight: 800, color: forecastedPct < 75 ? RED : GOLD }}>{fmt(forecastedMonthV)}</span>
              </div>
              <div style={{ fontSize: 9, color: GRAY }}>
                Estimated end volume at daily pace of <b>{fmt(Math.round(dailyRunRate))}</b> over remaining {totalDaysInMonth - currentDayOf} days.
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <SecHead title="Company 7-Day Revenue Trend" />
          <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <div style={{ minWidth: 460, height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={week7}>
                  <defs>
                    <linearGradient id="adminG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={GOLD} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={GOLD} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 9 }} tickFormatter={(v) => fmt(v)} />
                  <Tooltip formatter={(v: number) => [fmtF(v), "Global Bookings"]} />
                  <Area type="monotone" dataKey="value" stroke={GOLD} fill="url(#adminG)" strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>

        <Card>
          <SecHead title="Territory Volume Contribution" />
          <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <div style={{ minWidth: 460, height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} dataKey="value" label={false}>
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => fmtF(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: -10 }}>
            {pieData.map((d, i) => (
              <div key={d.name} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11 }}>
                <div style={{ width: 9, height: 9, borderRadius: "50%", background: COLORS[i % COLORS.length] }} />
                <span style={{ color: GRAY, fontWeight: 600 }}>
                  {d.name}: <b style={{ color: BLACK }}>{fmt(d.value)}</b>
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 6-Month comparative Target vs Achievement bar grid */}
      <Card style={{ marginBottom: 16 }}>
        <SecHead title="6-Month Sales Volumes vs Target Profile" />
        <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
          <div style={{ minWidth: 460, height: 190 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={month6List}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => fmt(v)} />
                <Tooltip formatter={(v: number) => [fmtF(v)]} />
                <Legend verticalAlign="top" height={32} />
                <Bar dataKey="target" fill={`${GOLD}33`} radius={[4, 4, 0, 0]} name="Benchmark Target" />
                <Bar dataKey="value" fill={GOLD} radius={[4, 4, 0, 0]} name="Actual Booking achievement" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Card>

      {/* Regional Teams Performance Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 16 }}>
        {teamStats.map((t) => {
          const percentageValue = Number(pct(t.todayV, t.target.daily));
          const lead = users.find((u) => u.id === t.tlId);
          const isDanger = percentageValue < 60;
          return (
            <Card key={t.id} gold>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 10, color: GOLD, fontWeight: 800, letterSpacing: 1.5, textTransform: "uppercase" }}>
                    TERRITORY · {t.code}
                  </div>
                  <div style={{ fontSize: 17, fontWeight: 900, color: BLACK, marginTop: 2 }}>{t.name}</div>
                  {lead && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                      <Av name={lead.name} size={24} />
                      <span style={{ fontSize: 12, color: GRAY }}>MGR: {lead.name}</span>
                      <CallBtn mobile={lead.mobile} />
                    </div>
                  )}
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 24, fontWeight: 900, color: percentageValue >= 80 ? GREEN : percentageValue >= 60 ? GOLD : RED }}>
                    {percentageValue}%
                  </div>
                  <div style={{ fontSize: 10, color: GRAY }}>Today Achievement</div>
                </div>
              </div>
              <PBar value={t.todayV} max={t.target.daily} color={isDanger ? RED : GOLD} showLabel />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
                <div style={{ padding: "8px 10px", background: "#f9fafb", borderRadius: 8, textAlign: "center" }}>
                  <div style={{ fontSize: 9, color: GRAY, fontWeight: 700 }}>REVENUE TODAY</div>
                  <div style={{ fontSize: 13, fontWeight: 900, color: BLACK }}>{fmt(t.todayV)}</div>
                </div>
                <div style={{ padding: "8px 10px", background: "#f9fafb", borderRadius: 8, textAlign: "center" }}>
                  <div style={{ fontSize: 9, color: GRAY, fontWeight: 700 }}>BOOKINGS TODAY</div>
                  <div style={{ fontSize: 13, fontWeight: 900, color: BLACK }}>{t.orders}</div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Gamified Live Sales Executive Leaderboard */}
      <Card>
        <SecHead title="🏆 Sales Executive Leaderboard Rankings — Today">
          <Btn size="sm" variant="outline" onClick={handleDownloadLeaderboard}>
            📥 CSV
          </Btn>
          <Btn size="sm" onClick={() => setAddOpen(true)}>
            ➕ Report Booking
          </Btn>
        </SecHead>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 645 }}>
            <thead style={{ background: GOLDP }}>
              <tr>
                {["Rank", "Staff Name", "Territory Team", "Achievement", "Target", "Completion Bar", "Order Volume", "Quick Call"].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "10px 13px",
                      textAlign: "left",
                      fontSize: 10,
                      color: GOLD,
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                      fontWeight: 800,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((fo, idx) => {
                const medalSymbol = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
                const hasMetGoal = fo.pctVal >= 80;
                const hasAvgGoal = fo.pctVal >= 60;
                return (
                  <tr key={fo.id} style={{ borderBottom: "1px solid #f9fafb" }}>
                    <td style={{ padding: "11px 13px", fontWeight: 900, color: idx < 3 ? GOLD : GRAY, fontSize: idx < 3 ? 16 : 13 }}>
                      {medalSymbol}
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <Av name={fo.name} size={30} />
                        <div>
                          <div style={{ fontWeight: 700, color: BLACK, fontSize: 13 }}>{fo.name}</div>
                          <div style={{ fontSize: 10, color: GRAY }}>ID: {fo.empId}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "11px 13px", color: GRAY, fontSize: 12 }}>{fo.team}</td>
                    <td style={{ padding: "11px 13px", fontWeight: 800, color: BLACK }}>{fmtF(fo.achievement)}</td>
                    <td style={{ padding: "11px 13px", color: GRAY, fontSize: 11 }}>{fmt(fo.target.daily)}</td>
                    <td style={{ padding: "11px 13px", minWidth: 120 }}>
                      <PBar
                        value={fo.achievement}
                        max={fo.target.daily}
                        height={6}
                        color={hasMetGoal ? GREEN : hasAvgGoal ? GOLD : RED}
                      />
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      <Badge text={`${fo.orders} Placements`} color="blue" />
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      <CallBtn mobile={fo.mobile} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Floating Add Bookings triggers */}
      <button
        onClick={() => setAddOpen(true)}
        title="Quick Record Sale"
        className="fixed bottom-7 right-6 w-15 h-15 rounded-full flex items-center justify-center text-white text-3xl font-bold cursor-pointer"
        style={{
          background: `linear-gradient(135deg, ${GOLD}, ${GOLDL})`,
          border: "none",
          boxShadow: `0 6px 24px ${GOLD}66`,
          zIndex: 100,
        }}
      >
        ＋
      </button>

      <AddSaleModal open={addOpen} onClose={() => setAddOpen(false)} onSave={onAdd} currentUser={cu} />
    </div>
  );
}
