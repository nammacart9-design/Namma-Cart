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
import { fmt, fmtF, pct, doDownloadCSV, getRelativeDates } from "../utils";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

interface TlDashboardProps {
  cu: User;
  sales: Sale[];
  users: User[];
  onAdd: (sale: Sale) => void;
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
  teams?: Team[];
}

export function TlDashboard({ cu, sales, users, onAdd, setSales, teams }: TlDashboardProps) {
  const [selFO, setSelFO] = useState("All");
  const [addOpen, setAddOpen] = useState(false);
  const { TODAY, WEEK_START, MONTH_START } = getRelativeDates();

  const teamSales = sales.filter((s) => s.teamName === cu.team);
  const myFOs = users.filter((u) => u.role === "FO" && u.team === cu.team);
  const admin = users.find((u) => u.role === "Admin");

  // Dynamically calculate company team target details
  const teamDailyTarget = myFOs.reduce((acc, f) => acc + f.target.daily, 0) || 200000;
  const teamWeeklyTarget = myFOs.reduce((acc, f) => acc + f.target.weekly, 0) || 1200000;
  const teamMonthlyTarget = myFOs.reduce((acc, f) => acc + f.target.monthly, 0) || 5200000;

  const todayTeam = teamSales.filter((s) => s.date === TODAY);
  const weekTeam = teamSales.filter((s) => s.date >= WEEK_START);
  const monthTeam = teamSales.filter((s) => s.date >= MONTH_START);

  const todayV = todayTeam.reduce((acc, s) => acc + s.invoiceValue, 0);
  const weekV = weekTeam.reduce((acc, s) => acc + s.invoiceValue, 0);
  const monthV = monthTeam.reduce((acc, s) => acc + s.invoiceValue, 0);

  const foStats = myFOs.map((fo) => {
    const fs = todayTeam.filter((s) => s.userId === fo.id);
    const val = fs.reduce((acc, s) => acc + s.invoiceValue, 0);
    const percentage = Number(pct(val, fo.target.daily));
    return {
      ...fo,
      achievement: val,
      pctVal: percentage,
      orders: fs.length,
    };
  });

  const displaySales =
    selFO === "All"
      ? teamSales
      : teamSales.filter((s) => {
          const matchedFO = myFOs.find((f) => f.name === selFO);
          return matchedFO ? s.userId === matchedFO.id : true;
        });

  // Team 7-day trend
  const week7 = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (6 - i));
    
    // Format as YYYY-MM-DD
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const r = String(dt.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${r}`;

    const dayValue = teamSales.filter((s) => s.date === dateStr).reduce((acc, s) => acc + s.invoiceValue, 0);
    const dayLabel = `${dt.getDate()}/${dt.getMonth() + 1}`;
    return { date: dayLabel, value: dayValue };
  });

  const handleDownloadTeamReport = () => {
    const summary = displaySales.map((s) => ({
      Order: s.orderId,
      Shop: s.shopName,
      Pincode: s.pincode,
      Value: s.invoiceValue,
      By: s.userName,
      Date: s.date,
      Time: s.time,
      Status: s.status,
    }));
    doDownloadCSV(summary, `team_${cu.team.replace(/ /g, "_")}_sales.csv`);
  };

  const handleEdit = (updated: Sale) => {
    setSales((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDelete = (deleted: Sale) => {
    setSales((prev) => prev.filter((s) => s.id !== deleted.id));
  };

  const below70FOs = foStats.filter((f) => f.pctVal < 70);

  return (
    <div>
      {/* Team leader Info Card */}
      <div
        style={{
          background: `linear-gradient(135deg, ${BLACK}, #1a1a1a)`,
          borderRadius: 20,
          padding: "20px 24px",
          marginBottom: 20,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", top: -30, right: -30, width: 140, height: 140, background: `${GOLD}15`, borderRadius: "50%" }} />
        <div style={{ color: "#fff" }}>
          <div style={{ fontSize: 12, color: `${GOLD}cc`, fontWeight: 700 }}>Territory Manager 👑 — {cu.team}</div>
          <div style={{ fontSize: 22, fontWeight: 900, marginTop: 3 }}>{cu.name}</div>
          <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 3 }}>
            ID: {cu.empId} · Managing: {myFOs.length} Active Field Sales Officers
          </div>
        </div>
        {admin && (
          <div style={{ marginTop: 14 }}>
            <CallBtn mobile={admin.mobile} label={`Call Admin — ${admin.name}`} />
          </div>
        )}
      </div>

      {/* Target vs Achieved Live Ledger (Daily in Rs) */}
      <DailyTargetLedger cu={cu} sales={sales} users={users} teams={teams} />

      {/* Team performance cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 20 }}>
        <KPI label="Team Daily Target" value={fmt(teamDailyTarget)} icon="🎯" />
        <KPI label="Team Today Sales" value={fmt(todayV)} color={GREEN} sub={`${todayTeam.length} placements`} icon="✅" />
        <KPI label="Team Daily Left" value={fmt(Math.max(teamDailyTarget - todayV, 0))} color={RED} icon="⏳" />
        <KPI label="Team Daily achievement" value={`${pct(todayV, teamDailyTarget)}%`} icon="📊" />
        <KPI label="Team Weekly Billing" value={fmt(weekV)} color={PURPLE} sub={`${weekTeam.length} bookings`} icon="📅" />
        <KPI label="Team Monthly Billing" value={fmt(monthV)} color={BLUE} sub={`${monthTeam.length} bookings`} icon="📈" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16, marginBottom: 16 }}>
        <Card gold>
          <SecHead title="Territory Progress Clock" />
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
            <RingGauge value={todayV} max={teamDailyTarget} label="Today Achievement" size={140} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: GRAY, marginBottom: 3 }}>
                <span>Weekly Total: {pct(weekV, teamWeeklyTarget)}%</span>
                <span>{fmt(weekV)} / {fmt(teamWeeklyTarget)}</span>
              </div>
              <PBar value={weekV} max={teamWeeklyTarget} color={PURPLE} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: GRAY, marginBottom: 3 }}>
                <span>Monthly Total: {pct(monthV, teamMonthlyTarget)}%</span>
                <span>{fmt(monthV)} / {fmt(teamMonthlyTarget)}</span>
              </div>
              <PBar value={monthV} max={teamMonthlyTarget} color={BLUE} />
            </div>
          </div>
        </Card>

        <Card>
          <SecHead title="Team Weekly sales trend" />
          <div style={{ width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <div style={{ minWidth: 460, height: 210 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={week7}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => fmt(v)} />
                  <Tooltip formatter={(v: number) => [fmtF(v), "Team Bookings"]} />
                  <Bar dataKey="value" fill={GOLD} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
      </div>

      {/* Exception monitoring box */}
      {below70FOs.length > 0 && (
        <Card style={{ marginBottom: 16, border: `1.5px solid ${RED}22` }}>
          <SecHead title="⚠️ Performance Alert — FOs achieving below 70% today">
            <Btn
              size="sm"
              variant="danger"
              onClick={() => {
                const csvData = below70FOs.map((f) => ({
                  Name: f.name,
                  ID: f.empId,
                  Mobile: f.mobile,
                  Achievement: f.achievement,
                  Target: f.target.daily,
                  "Percentage %": f.pctVal + "%",
                }));
                doDownloadCSV(csvData, "attention_required_staff.csv");
              }}
            >
              📥 Export Alert List
            </Btn>
          </SecHead>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
            {below70FOs.map((fo) => (
              <div
                key={fo.id}
                style={{
                  padding: 14,
                  background: "#fff5f5",
                  border: `1px solid ${RED}33`,
                  borderRadius: 12,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <Av name={fo.name} size={32} />
                    <div>
                      <div style={{ fontWeight: 700, color: BLACK, fontSize: 13 }}>{fo.name}</div>
                      <div style={{ fontSize: 10, color: GRAY }}>{fo.empId}</div>
                    </div>
                  </div>
                  <Badge text={`${fo.pctVal}%`} color="red" />
                </div>
                <PBar value={fo.achievement} max={fo.target.daily} color={RED} showLabel />
                <div style={{ marginTop: 10 }}>
                  <CallBtn mobile={fo.mobile} label={`Help ${fo.name.split(" ")[0]}`} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* All FO Cards Grid */}
      <Card style={{ marginBottom: 16 }}>
        <SecHead title="Team Personnel Ledger">
          <Btn size="sm" onClick={() => setAddOpen(true)}>
            ➕ Book Own Sale
          </Btn>
        </SecHead>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
          {foStats.map((fo) => {
            const hasMetGoal = fo.pctVal >= 90;
            const hasAverageGoal = fo.pctVal >= 70;
            return (
              <div
                key={fo.id}
                style={{
                  padding: 14,
                  background: hasMetGoal ? "#d1fae511" : hasAverageGoal ? GOLDP : "#fff5f5",
                  border: `1.5px solid ${hasMetGoal ? "#6ee7b7" : hasAverageGoal ? GOLD + "44" : RED + "44"}`,
                  borderRadius: 14,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <Av name={fo.name} size={32} />
                    <div>
                      <div style={{ fontWeight: 700, color: BLACK, fontSize: 13 }}>{fo.name}</div>
                      <div style={{ fontSize: 10, color: GRAY }}>{fo.orders} placements today</div>
                    </div>
                  </div>
                  <Badge text={`${fo.pctVal}%`} color={hasMetGoal ? "green" : hasAverageGoal ? "gold" : "red"} />
                </div>
                <PBar
                  value={fo.achievement}
                  max={fo.target.daily}
                  color={hasMetGoal ? GREEN : hasAverageGoal ? GOLD : RED}
                  showLabel
                />
                <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                  <CallBtn mobile={fo.mobile} />
                  <button
                    onClick={() => setSelFO(fo.name)}
                    style={{
                      background: GOLDP,
                      color: GOLD,
                      border: "none",
                      borderRadius: 7,
                      padding: "5px 10px",
                      fontSize: 11,
                      cursor: "pointer",
                      fontWeight: 700,
                    }}
                  >
                    📊 Filter
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Team Sales Detailed List */}
      <Card>
        <SecHead title="Territory Bookings History">
          <select
            value={selFO}
            onChange={(e) => setSelFO(e.target.value)}
            style={{
              border: "1px solid rgba(255, 255, 255, 0.15)",
              borderRadius: 8,
              padding: "6px 12px",
              fontSize: 12,
              color: "#f8fafc",
              fontWeight: 600,
              background: "rgba(15, 23, 42, 0.8)",
              outline: "none",
            }}
          >
            <option value="All">All Team FOs</option>
            {myFOs.map((f) => (
              <option key={f.id} value={f.name}>
                {f.name}
              </option>
            ))}
          </select>
          <Btn size="sm" variant="outline" onClick={handleDownloadTeamReport}>
            📥 CSV
          </Btn>
        </SecHead>
        <SalesTable
          sales={displaySales}
          currentUser={cu}
          showTeam={selFO === "All"}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </Card>

      {/* Floating Record button */}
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
