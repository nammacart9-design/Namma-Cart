import React, { useState } from "react";
import { User, Sale, Team } from "../types";
import { Card, SecHead, PBar, Badge, GOLD, GOLDP, GREEN, RED, GRAY, BLACK, BLUE } from "./UI";
import { fmt, pct, getRelativeDates } from "../utils";

interface DailyTargetLedgerProps {
  cu: User;
  sales: Sale[];
  users: User[];
  teams?: Team[];
}

export function DailyTargetLedger({ cu, sales, users, teams = [] }: DailyTargetLedgerProps) {
  const [activeTab, setActiveTab] = useState<"overall" | "teams" | "individuals">("overall");

  const { TODAY } = getRelativeDates();
  const todaySales = sales.filter((s) => s.date === TODAY);
  const todayV = todaySales.reduce((acc, s) => acc + s.invoiceValue, 0);

  // Global static/dynamic daily target
  const GDAILY = Number(localStorage.getItem("nammacart_global_target_d") || "435000");

  // Determine which options/levels are visible based on logged-in role
  const isAdmin = cu.role === "Admin";
  const isTL = cu.role === "TL";
  const isFO = cu.role === "FO";

  // 1. Overall Team List calculated
  const computedTeams = (teams.length ? teams : []).map((t) => {
    const ts = todaySales.filter((s) => s.teamName === t.name);
    const achieved = ts.reduce((acc, s) => acc + s.invoiceValue, 0);
    const target = t.target?.daily || 150000;
    return {
      name: t.name,
      code: t.code,
      achieved,
      target,
      percentage: Number(pct(achieved, target)),
      orders: ts.length,
    };
  });

  // 2. Individual FO performance
  const fOfficers = users.filter((u) => u.role === "FO");
  const computedFOs = fOfficers.map((fo) => {
    const fs = todaySales.filter((s) => s.userId === fo.id);
    const achieved = fs.reduce((acc, s) => acc + s.invoiceValue, 0);
    const target = fo.target?.daily || 80000;
    return {
      id: fo.id,
      name: fo.name,
      empId: fo.empId,
      team: fo.team,
      achieved,
      target,
      percentage: Number(pct(achieved, target)),
      orders: fs.length,
    };
  }).sort((a, b) => b.percentage - a.percentage);

  // Filter lists based on role privileges
  const allowedTabs: { id: "overall" | "teams" | "individuals"; label: string }[] = [];
  if (isAdmin) {
    allowedTabs.push(
      { id: "overall", label: "🏢 Overall Corporate" },
      { id: "teams", label: "👥 Team-wise (Territories)" },
      { id: "individuals", label: "🏃 Individual Representatives" }
    );
  } else if (isTL) {
    allowedTabs.push(
      { id: "teams", label: `👥 My Team (${cu.team})` },
      { id: "individuals", label: "🏃 My Team Representatives" }
    );
  } else {
    allowedTabs.push(
      { id: "overall", label: "👥 My Team Ledger" },
      { id: "individuals", label: "🏃 My Performance" }
    );
  }

  // Ensure default active tab is available
  React.useEffect(() => {
    const ids = allowedTabs.map((t) => t.id);
    if (!ids.includes(activeTab) && ids.length) {
      setActiveTab(ids[0]);
    }
  }, [cu.role, activeTab]);

  return (
    <Card gold style={{ marginBottom: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 10, color: GOLD, fontWeight: 800, textTransform: "uppercase", letterSpacing: 1.5 }}>
            🎯 Live Performance Ledger (Daily in ₹)
          </div>
          <SecHead title="Target vs Achieved Index Tracker" />
        </div>
        <div style={{ display: "flex", gap: 4, background: "#f1f5f9", padding: 3, borderRadius: 10, flexWrap: "wrap" }}>
          {allowedTabs.map((tab) => {
            const isSel = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: isSel ? "#ffffff" : "transparent",
                  color: isSel ? BLACK : GRAY,
                  border: "none",
                  borderRadius: 8,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: isSel ? 800 : 500,
                  cursor: "pointer",
                  boxShadow: isSel ? "0 2px 4px rgba(0,0,0,0.05)" : "none",
                  transition: "all 0.15s ease",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* OVERALL TAB */}
      {activeTab === "overall" && (
        <div style={{ background: "#f8fafc", borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 10, color: GRAY, fontWeight: 700, textTransform: "uppercase" }}>CONSOLIDATED OVERALL DAILY TARGET</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: BLACK, marginTop: 2 }}>
                ₹{fmt(GDAILY)} <span style={{ fontSize: 12, color: GRAY, fontWeight: 500 }}>Target</span>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 10, color: GRAY, fontWeight: 700, textTransform: "uppercase" }}>TOTAL ACHIEVED TODAY</div>
              <div style={{ fontSize: 24, fontWeight: 900, color: GREEN, marginTop: 2 }}>
                ₹{fmt(todayV)} <span style={{ fontSize: 11, color: GRAY, fontWeight: 500 }}>({pct(todayV, GDAILY)}%)</span>
              </div>
            </div>
          </div>
          
          <div style={{ marginBottom: 16 }}>
            <PBar value={todayV} max={GDAILY} color={todayV >= GDAILY ? GREEN : GOLD} height={12} showLabel />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
            <div style={{ padding: 12, background: "#ffffff", borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 10, color: GRAY, fontWeight: 700 }}>REMAINING TO MEET TARGET</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: GDAILY - todayV > 0 ? RED : GREEN, marginTop: 2 }}>
                {GDAILY - todayV > 0 ? `₹${fmt(GDAILY - todayV)} Remaining` : "⭐ Target Achieved!"}
              </div>
            </div>
            <div style={{ padding: 12, background: "#ffffff", borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 10, color: GRAY, fontWeight: 700 }}>TODAY'S PLACEMENTS VOLUME</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: BLACK, marginTop: 2 }}>
                {todaySales.length} Bookings Approved
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TEAMS TAB */}
      {activeTab === "teams" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {computedTeams.map((team) => {
            const tl = users.find((u) => u.team === team.name && u.role === "TL");
            // Highlight current user's team if TL
            const isMyTeam = isTL && cu.team === team.name;
            const meetsTarget = team.percentage >= 100;

            return (
              <div
                key={team.name}
                style={{
                  background: isMyTeam ? `${GOLD}09` : "#f8fafc",
                  borderRadius: 12,
                  padding: 14,
                  border: isMyTeam ? `1px solid ${GOLD}` : "1px solid #e2e8f0",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10, marginBottom: 8 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 14, fontWeight: 800, color: BLACK }}>👥 Team {team.name} ({team.code})</span>
                      {isMyTeam && <Badge text="My Territory" color="green" />}
                      {meetsTarget && <Badge text="Target Met 🌟" color="gold" />}
                    </div>
                    {tl && <span style={{ fontSize: 11, color: GRAY }}>Supervisor Incharge: <b>{tl.name}</b></span>}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: BLACK }}>
                      ₹{fmt(team.achieved)} / <span style={{ color: GRAY }}>₹{fmt(team.target)}</span>
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: meetsTarget ? GREEN : GOLD }}>
                      {team.percentage}% Achieved · {team.orders} bookings
                    </div>
                  </div>
                </div>

                <PBar value={team.achieved} max={team.target} color={meetsTarget ? GREEN : GOLD} height={8} />
              </div>
            );
          })}
        </div>
      )}

      {/* INDIVIDUAL TAB */}
      {activeTab === "individuals" && (
        <div style={{ maxHeight: 310, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, paddingRight: 4 }}>
          {computedFOs
            .filter((fo) => {
              if (isTL && fo.team !== cu.team) return false;
              if (isFO && fo.id !== cu.id) return false;
              return true;
            })
            .map((fo) => {
              const meetsTarget = fo.percentage >= 100;
              const isMe = fo.id === cu.id;

              return (
                <div
                  key={fo.id}
                  style={{
                    background: isMe ? `${GOLD}11` : "#f8fafc",
                    borderRadius: 10,
                    padding: 12,
                    border: isMe ? `1.5px solid ${GOLD}` : "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
                    <div>
                      <span style={{ fontSize: 12, fontWeight: 800, color: BLACK }}>
                        🏃 {fo.name} {isMe ? " (You)" : ""}
                      </span>
                      <span style={{ fontSize: 10, color: GRAY, marginLeft: 6 }}>({fo.empId} · Team {fo.team.replace(" Bangalore", "")})</span>
                    </div>
                    <div style={{ textAlign: "right", fontSize: 11 }}>
                      <span style={{ fontWeight: 800, color: BLACK }}>₹{fmt(fo.achieved)}</span>
                      <span style={{ color: GRAY }}> / ₹{fmt(fo.target)}</span>
                      <span style={{ fontWeight: 700, color: meetsTarget ? GREEN : GOLD, marginLeft: 8 }}>
                        ({fo.percentage}%)
                      </span>
                    </div>
                  </div>
                  <PBar value={fo.achieved} max={fo.target} color={meetsTarget ? GREEN : GOLD} height={6} />
                </div>
              );
            })}
        </div>
      )}
    </Card>
  );
}
