import React, { useState } from "react";
import { User, Sale } from "../types";
import {
  KPI,
  Card,
  SecHead,
  RingGauge,
  PBar,
  Btn,
  CallBtn,
  GOLD,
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
import { fmt, fmtF, pct, doDownloadCSV, getRelativeDates } from "../utils";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";

interface FoDashboardProps {
  cu: User;
  sales: Sale[];
  users: User[];
  onAdd: (sale: Sale) => void;
}

export function FoDashboard({ cu, sales, users, onAdd }: FoDashboardProps) {
  const [addOpen, setAddOpen] = useState(false);
  const { TODAY, WEEK_START, MONTH_START } = getRelativeDates();

  const mySales = sales.filter((s) => s.userId === cu.id);
  const todayS = mySales.filter((s) => s.date === TODAY);
  const weekS = mySales.filter((s) => s.date >= WEEK_START);
  const monthS = mySales.filter((s) => s.date >= MONTH_START);

  const todayV = todayS.reduce((acc, s) => acc + s.invoiceValue, 0);
  const weekV = weekS.reduce((acc, s) => acc + s.invoiceValue, 0);
  const monthV = monthS.reduce((acc, s) => acc + s.invoiceValue, 0);

  const tg = cu.target || { daily: 80000, weekly: 480000, monthly: 2100000 };
  const remainingToday = Math.max(tg.daily - todayV, 0);

  const tlUser = users.find((u) => u.name === cu.manager && u.role === "TL");
  const admin = users.find((u) => u.role === "Admin");

  // Generate 7-day history for personal trends
  const week7 = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (6 - i));
    
    // Format as YYYY-MM-DD
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const r = String(dt.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${r}`;

    const dayValue = mySales.filter((s) => s.date === dateStr).reduce((acc, s) => acc + s.invoiceValue, 0);
    const dayLabel = `${dt.getDate()}/${dt.getMonth() + 1}`;
    return { date: dayLabel, value: dayValue };
  });

  // Today - Hourly timeline sales (9 AM to 6 PM)
  const hoursList = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
  const hrData = hoursList.map((hour) => {
    const isPM = hour >= 12;
    const hh = hour % 12 || 12;
    const ap = isPM ? "PM" : "AM";
    const hourLabel = `${hh}${ap}`;

    const val = todayS
      .filter((s) => {
        // Match string hours e.g. "09:15 AM"
        const timeHour = parseInt(s.time.split(":")[0]);
        const timeAMPM = s.time.split(" ")[1];
        return timeHour === hh && timeAMPM === ap;
      })
      .reduce((acc, s) => acc + s.invoiceValue, 0);

    return { hour: hourLabel, value: val };
  });

  const handleExportToday = () => {
    const todayLogs = todayS.map((s) => ({
      "Order ID": s.orderId,
      Shop: s.shopName,
      Pincode: s.pincode,
      Value: s.invoiceValue,
      Time: s.time,
      Status: s.status,
    }));
    doDownloadCSV(todayLogs, `${cu.name.replace(/ /g, "_")}_orders_today.csv`);
  };

  return (
    <div>
      {/* Team Ribbon Banner */}
      <div
        style={{
          background: `linear-gradient(135deg, ${GOLD} 0%, ${GOLDL} 100%)`,
          borderRadius: 16,
          padding: "14px 20px",
          marginBottom: 16,
          display: "flex",
          alignItems: "center",
          gap: 12,
          boxShadow: `0 4px 15px ${GOLD}22`,
        }}
      >
        <span style={{ fontSize: 28 }}>🏢</span>
        <div>
          <div style={{ fontSize: 11, color: "#00000066", fontWeight: 700, textTransform: "uppercase", letterSpacing: 1 }}>
            Territory Team
          </div>
          <div style={{ fontSize: 20, fontWeight: 900, color: BLACK }}>{cu.team}</div>
        </div>
        <div style={{ marginLeft: "auto", textAlign: "right" }}>
          <div style={{ fontSize: 11, color: "#00000066", fontWeight: 700 }}>Reporting TL</div>
          <div style={{ fontSize: 14, fontWeight: 800, color: BLACK }}>{cu.manager || "—"}</div>
        </div>
      </div>

      {/* Staff ID Header Card */}
      <div
        style={{
          background: `linear-gradient(135deg, ${BLACK} 0%, #1a1a1a 100%)`,
          borderRadius: 20,
          padding: "20px 24px",
          marginBottom: 20,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", top: -30, right: -30, width: 150, height: 150, background: `${GOLD}15`, borderRadius: "50%" }} />
        <div style={{ color: "#fff" }}>
          <div style={{ fontSize: 12, color: `${GOLD}cc`, fontWeight: 700 }}>Welcome Back 👋</div>
          <div style={{ fontSize: 22, fontWeight: 900, marginTop: 3 }}>{cu.name}</div>
          <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 3 }}>ID: {cu.empId} · Designation: Field Sales Officer</div>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
          {tlUser && <CallBtn mobile={tlUser.mobile} label={`Call TL — ${tlUser.name}`} />}
          {admin && <CallBtn mobile={admin.mobile} label={`Call Admin — ${admin.name}`} />}
        </div>
      </div>

      {/* Target vs Achieved Live Ledger (Daily in Rs) */}
      <DailyTargetLedger cu={cu} sales={sales} users={users} />

      {/* Summary KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 20 }}>
        <KPI label="Daily Target" value={fmt(tg.daily)} icon="🎯" />
        <KPI label="Today's Bookings" value={fmt(todayV)} color={GREEN} icon="✅" sub={`${todayS.length} placements`} />
        <KPI label="Remaining Daily" value={fmt(remainingToday)} color={remainingToday > 0 ? RED : GREEN} icon="⏳" />
        <KPI label="Target Achieved" value={`${pct(todayV, tg.daily)}%`} icon="📊" />
        <KPI label="Weekly Billing" value={fmt(weekV)} color={PURPLE} icon="📅" sub={`${weekS.length} bookings`} />
        <KPI label="Monthly Billing" value={fmt(monthV)} color={BLUE} icon="📈" sub={`${monthS.length} bookings`} />
      </div>

      {/* Analytics Visualizers Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, marginBottom: 16 }}>
        <Card gold>
          <SecHead title="Achievement Rings" />
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
            <RingGauge value={todayV} max={tg.daily} label="Today's Target" size={150} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: GRAY, marginBottom: 3 }}>
                <span>Weekly: {pct(weekV, tg.weekly)}%</span>
                <span>{fmt(weekV)} / {fmt(tg.weekly)}</span>
              </div>
              <PBar value={weekV} max={tg.weekly} color={PURPLE} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: GRAY, marginBottom: 3 }}>
                <span>Monthly: {pct(monthV, tg.monthly)}%</span>
                <span>{fmt(monthV)} / {fmt(tg.monthly)}</span>
              </div>
              <PBar value={monthV} max={tg.monthly} color={BLUE} />
            </div>
          </div>
        </Card>

        <Card>
          <SecHead title="My 7-Day Performance" />
          <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <div style={{ minWidth: 460, height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={week7}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => fmt(v)} />
                  <Tooltip formatter={(v: number) => [fmtF(v), "Sales Amount"]} />
                  <Bar dataKey="value" fill={GOLD} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
      </div>

      {/* Hourly timeline Area Chart */}
      <Card style={{ marginBottom: 16 }}>
        <SecHead title="Today's Sales Timeline (Hourly)" />
        <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
          <div style={{ minWidth: 460, height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hrData}>
                <defs>
                  <linearGradient id="hourG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={GOLD} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={GOLD} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 9 }} tickFormatter={(v) => fmt(v)} />
                <Tooltip formatter={(v: number) => [fmtF(v), "Amount Booked"]} />
                <Area type="monotone" dataKey="value" stroke={GOLD} fill="url(#hourG)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Card>

      {/* Personal Register Log */}
      <Card>
        <SecHead title="Today's Registered bookings">
          {todayS.length > 0 && (
            <Btn size="sm" variant="outline" onClick={handleExportToday}>
              📥 Download Today
            </Btn>
          )}
        </SecHead>
        <SalesTable
          sales={todayS.length ? todayS : mySales.slice(0, 10)}
          currentUser={cu}
          showTeam={false}
          onEdit={(updated) => onAdd(updated)} // Fallback mapping
          onDelete={() => {}}
        />
      </Card>

      {/* Sticky Bottom PLUS Action Button */}
      <button
        onClick={() => setAddOpen(true)}
        title="Record New Booking"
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
