import React, { useState } from "react";
import { User, Sale } from "../types";
import { Card, SecHead, KPI, Btn, CallBtn, FInput, DatePill, Badge, Av, PBar, GOLD, GOLDP, BLACK, GRAY, GREEN, RED, BLUE } from "./UI";
import { applyDateFilter, pct, fmt, fmtF, doDownloadCSV, doPrint } from "../utils";
import { INIT_TEAMS } from "../data";

interface ReportsPageProps {
  cu: User;
  sales: Sale[];
  users: User[];
}

export function ReportsPage({ cu, sales, users }: ReportsPageProps) {
  const [rType, setRType] = useState("Today Report");
  const [scope, setScope] = useState("overall");
  const [selTeam, setSelTeam] = useState("All Teams");
  const [selPerson, setSelPerson] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const REPORT_TYPES = [
    "Today Report",
    "Yesterday Report",
    "12 PM Checkpoint",
    "3 PM Checkpoint",
    "EOD Report",
    "Weekly Report",
    "Monthly Report",
    "Custom Report",
  ];

  // Restrict access depending on authorization levels
  const baseSales =
    cu.role === "FO"
      ? sales.filter((s) => s.userId === cu.id)
      : cu.role === "TL"
      ? sales.filter((s) => s.teamName === cu.team)
      : sales;

  // Map filters programmatically
  const dateMap: Record<string, string> = {
    "Today Report": "Today",
    "Yesterday Report": "Yesterday",
    "Weekly Report": "This Week",
    "Monthly Report": "This Month",
    "EOD Report": "Today",
    "12 PM Checkpoint": "Today",
    "3 PM Checkpoint": "Today",
    "Custom Report": "Custom",
  };

  let dateSales = applyDateFilter(baseSales, dateMap[rType] || "Today", from, to);

  // Apply checkpoint hour constraints
  if (rType === "12 PM Checkpoint") {
    dateSales = dateSales.filter((s) => {
      const pm = s.time.includes("PM");
      const h = parseInt(s.time.split(":")[0]);
      return !pm || (pm && h === 12);
    });
  }
  if (rType === "3 PM Checkpoint") {
    dateSales = dateSales.filter((s) => {
      const pm = s.time.includes("PM");
      const h = parseInt(s.time.split(":")[0]);
      return !pm || h === 12 || (pm && h <= 3);
    });
  }

  if (selTeam !== "All Teams" && cu.role === "Admin") {
    dateSales = dateSales.filter((s) => s.teamName === selTeam);
  }

  // Filter candidates for list
  const candidates =
    cu.role === "FO"
      ? users.filter((u) => u.id === cu.id)
      : cu.role === "TL"
      ? users.filter((u) => u.role === "FO" && u.team === cu.team)
      : users.filter((u) => u.role !== "Admin");

  const filteredUsers =
    scope === "individual" && selPerson !== "All"
      ? candidates.filter((u) => u.name === selPerson)
      : scope === "team" && selTeam !== "All Teams"
      ? candidates.filter((u) => u.team === selTeam)
      : candidates;

  const rows = filteredUsers
    .map((u) => {
      const us = dateSales.filter((s) => s.userId === u.id);
      const val = us.reduce((acc, s) => acc + s.invoiceValue, 0);
      const percentage = Number(pct(val, u.target.daily));
      let rating = "Needs Push";
      if (percentage >= 90) rating = "Excellent";
      else if (percentage >= 70) rating = "Good";
      else if (percentage >= 50) rating = "Average";

      return {
        ...u,
        achievement: val,
        orders: us.length,
        remaining: Math.max(u.target.daily - val, 0),
        pctVal: percentage,
        rating,
      };
    })
    .sort((a, b) => b.pctVal - a.pctVal);

  const totalSum = rows.reduce((acc, r) => acc + r.achievement, 0);
  const totalOrders = rows.reduce((acc, r) => acc + r.orders, 0);
  const averagePct = rows.length ? (rows.reduce((acc, r) => acc + r.pctVal, 0) / rows.length).toFixed(1) : "0.0";

  const handleDownloadCSV = () => {
    if (!rows.length) {
      alert("No data available to print.");
      return;
    }
    const csvData = rows.map((r, i) => ({
      Rank: i + 1,
      Name: r.name,
      "Employee ID": r.empId,
      Team: r.team,
      Mobile: r.mobile,
      "Daily Target": r.target.daily,
      Achievement: r.achievement,
      Remaining: r.remaining,
      "Pct Completed": r.pctVal + "%",
      Placements: r.orders,
      Rating: r.rating,
    }));
    doDownloadCSV(csvData, `${rType.replace(/ /g, "_")}_export.csv`);
  };

  const handleDownloadExcel = () => {
    if (!rows.length) {
      alert("No data available to download.");
      return;
    }
    // Tab-delimited formatting inside an XLS container with BOM prefix
    const keys = ["Rank", "Name", "ID", "Territory", "Mobile", "Target", "Achievement", "Remaining", "Pct", "Orders", "Status"];
    const records = rows.map((r, i) => [
      i + 1,
      r.name,
      r.empId,
      r.team,
      r.mobile,
      r.target.daily,
      r.achievement,
      r.remaining,
      r.pctVal + "%",
      r.orders,
      r.rating,
    ]);

    const header = keys.join("\t");
    const body = records.map((rec) => rec.join("\t")).join("\n");
    const content = "\uFEFF" + header + "\n" + body;

    const blob = new Blob([content], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${rType.replace(/ /g, "_")}_matrix.xls`;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 500);
  };

  const handlePrintReport = () => {
    if (!rows.length) {
      alert("No report constructed.");
      return;
    }
    const thead = `<tr>
      <th>Rank</th>
      <th>Employee</th>
      <th>ID</th>
      <th>Territory</th>
      <th>Mobile</th>
      <th>Daily Target</th>
      <th>Achievement</th>
      <th>Remaining</th>
      <th>Completion %</th>
      <th>Orders</th>
      <th>Status</th>
    </tr>`;

    const body = rows
      .map((r, i) => {
        const cls = r.pctVal >= 90 ? "g" : r.pctVal >= 75 ? "y" : "r";
        return `<tr>
        <td>${i + 1}</td>
        <td><b>${r.name}</b></td>
        <td>${r.empId}</td>
        <td>${r.team}</td>
        <td>${r.mobile}</td>
        <td>${fmtF(r.target.daily)}</td>
        <td class="g"><b>${fmtF(r.achievement)}</b></td>
        <td class="r">${fmtF(r.remaining)}</td>
        <td class="${cls}"><b>${r.pctVal}%</b></td>
        <td>${r.orders}</td>
        <td>${r.rating}</td>
      </tr>`;
      })
      .join("");

    const totalTarget = rows.reduce((acc, r) => acc + r.target.daily, 0);
    const totalRemaining = rows.reduce((acc, r) => acc + r.remaining, 0);
    const footer = `<tfoot>
      <tr>
        <td colspan="5"><b>CONSOLIDATED SUMMARY (${rows.length} Staff)</b></td>
        <td><b>${fmtF(totalTarget)}</b></td>
        <td><b class="g">${fmtF(totalSum)}</b></td>
        <td><b class="r">${fmtF(totalRemaining)}</b></td>
        <td><b>${averagePct}% avg</b></td>
        <td><b>${totalOrders}</b></td>
        <td></td>
      </tr>
    </tfoot>`;

    doPrint(
      rType,
      `<table>
        <thead>${thead}</thead>
        <tbody>${body}</tbody>
        ${footer}
      </table>`
    );
  };

  const availTeams = cu.role === "Admin" ? INIT_TEAMS : INIT_TEAMS.filter((t) => t.name === cu.team);
  const availPersons = scope === "team" && selTeam !== "All Teams" ? candidates.filter((u) => u.team === selTeam) : candidates;

  return (
    <div>
      {/* Report selector controls */}
      <Card style={{ marginBottom: 16 }}>
        <SecHead title="⚙️ Custom Report Builder" />

        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: GRAY, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>
            Template Select
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {REPORT_TYPES.map((r) => {
              const active = rType === r;
              return (
                <button
                  key={r}
                  onClick={() => setRType(r)}
                  style={{
                    background: active ? GOLD : "#f3f4f6",
                    color: active ? "#fff" : GRAY,
                    border: "none",
                    borderRadius: 8,
                    padding: "6px 12px",
                    fontSize: 11,
                    cursor: "pointer",
                    fontWeight: 700,
                    transition: "all 0.1s",
                  }}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>

        {rType === "Custom Report" && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: GRAY, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>
              Custom Date Span
            </div>
            <div style={{ display: "inline-flex", gap: 10, alignItems: "center" }}>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                style={{ border: "1.5px solid #e5e7eb", borderRadius: 8, padding: "7px 12px", fontSize: 13 }}
              />
              <span style={{ color: GRAY }}>→</span>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                style={{ border: "1.5px solid #e5e7eb", borderRadius: 8, padding: "7px 12px", fontSize: 13 }}
              />
            </div>
          </div>
        )}

        {cu.role !== "FO" && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: GRAY, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>
              Organizational Scope
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(cu.role === "Admin"
                ? [
                    ["overall", "🏢 Global consolidated"],
                    ["team", "🏢 Territory Team-wide"],
                    ["individual", "👤 Individual Salesperson"],
                  ]
                : [
                    ["overall", "🏢 Territory Team-wide"],
                    ["individual", "👤 Individual Salesperson"],
                  ]
              ).map(([v, l]) => {
                const active = scope === v;
                return (
                  <button
                    key={v}
                    onClick={() => {
                      setScope(v);
                      if (v === "overall") {
                        setSelTeam("All Teams");
                        setSelPerson("All");
                      }
                    }}
                    style={{
                      background: active ? GOLD : "#f3f4f6",
                      color: active ? "#fff" : GRAY,
                      border: "none",
                      borderRadius: 8,
                      padding: "7px 14px",
                      fontSize: 12,
                      cursor: "pointer",
                      fontWeight: 700,
                      transition: "all 0.1s",
                    }}
                  >
                    {l}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          {cu.role === "Admin" && (scope === "team" || scope === "individual") && (
            <div>
              <div style={{ fontSize: 11, color: GRAY, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
                Active Territory Filter
              </div>
              <select
                value={selTeam}
                onChange={(e) => {
                  setSelTeam(e.target.value);
                  setSelPerson("All");
                }}
                style={{
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  borderRadius: 8,
                  padding: "8px 14px",
                  fontSize: 13,
                  color: "#f8fafc",
                  fontWeight: 600,
                  minWidth: 180,
                  background: "rgba(15, 23, 42, 0.8)",
                  outline: "none",
                }}
              >
                <option value="All Teams">All Territory Teams</option>
                {availTeams.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {scope === "individual" && (
            <div>
              <div style={{ fontSize: 11, color: GRAY, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
                Target Sales Person
              </div>
              <select
                value={selPerson}
                onChange={(e) => setSelPerson(e.target.value)}
                style={{
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  borderRadius: 8,
                  padding: "8px 14px",
                  fontSize: 13,
                  color: "#f8fafc",
                  fontWeight: 600,
                  minWidth: 200,
                  background: "rgba(15, 23, 42, 0.8)",
                  outline: "none",
                }}
              >
                <option value="All">All Territory Persons</option>
                {availPersons.map((u) => (
                  <option key={u.id} value={u.name}>
                    {u.name} ({u.empId})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Btn onClick={handleDownloadCSV}>📥 Download CSV</Btn>
          <Btn variant="outline" onClick={handleDownloadExcel}>
            📊 Download Excel (.xls)
          </Btn>
          <Btn variant="outline" onClick={handlePrintReport}>
            🖨️ Print / Save PDF
          </Btn>
        </div>
      </Card>

      {/* Numerical summaries */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 12, marginBottom:16 }}>
        <KPI label="Staff Queried" value={rows.length} icon="👥" />
        <KPI label="Billing Sum" value={fmt(totalSum)} color={GOLD} icon="💰" />
        <KPI label="Order placements" value={totalOrders} color={BLUE} icon="📦" />
        <KPI label="Average Achievement" value={`${averagePct}%`} color={PERCENTAGE_COLOR(Number(averagePct))} icon="📊" />
        <KPI label="Excellent Performers (≥90%)" value={rows.filter((r) => r.pctVal >= 90).length} color={GREEN} icon="⭐" />
        <KPI label="Lagging Performers (<50%)" value={rows.filter((r) => r.pctVal < 50).length} color={RED} icon="⚠️" />
      </div>

      {/* Render Compiled Table Card */}
      <Card>
        <SecHead title={`${rType} — Scope Dashboard`}>
          <div style={{ display: "flex", gap: 6 }}>
            <Btn size="sm" variant="outline" onClick={handleDownloadCSV}>
              CSV
            </Btn>
            <Btn size="sm" variant="outline" onClick={handleDownloadExcel}>
              Excel
            </Btn>
            <Btn size="sm" variant="outline" onClick={handlePrintReport}>
              Print
            </Btn>
          </div>
        </SecHead>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 860 }}>
            <thead style={{ background: GOLDP }}>
              <tr>
                {["Rank", "Employee Name", "ID", "Territory Team", "Mobile", "Quota Target", "Achievement", "Remaining", "Completion Progress", "Placements", "Rating"].map((h) => (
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
              {rows.length === 0 && (
                <tr>
                  <td colSpan={11} style={{ padding: 40, textAlign: "center", color: GRAY }}>
                    No staff records available for active report.
                  </td>
                </tr>
              )}
              {rows.map((r, idx) => {
                const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
                const completionClr = r.pctVal >= 90 ? GREEN : r.pctVal >= 75 ? GOLD : RED;
                return (
                  <tr key={r.id} style={{ borderBottom: "1px solid #f9fafb" }}>
                    <td style={{ padding: "11px 13px", color: idx < 3 ? GOLD : GRAY, fontWeight: idx < 3 ? 900 : 500, fontSize: idx < 3 ? 15 : 12 }}>
                      {medal}
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <Av name={r.name} size={28} />
                        <span style={{ fontWeight: 700, color: BLACK, fontSize: 13 }}>{r.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: "11px 13px", color: GOLD, fontSize: 11, fontWeight: 700 }}>{r.empId}</td>
                    <td style={{ padding: "11px 13px", color: GRAY, fontSize: 12 }}>{r.team}</td>
                    <td style={{ padding: "11px 13px" }}>
                      <CallBtn mobile={r.mobile} label={r.mobile} />
                    </td>
                    <td style={{ padding: "11px 13px", fontWeight: 700, color: BLACK }}>{fmtF(r.target.daily)}</td>
                    <td style={{ padding: "11px 13px", fontWeight: 800, color: GREEN }}>{fmtF(r.achievement)}</td>
                    <td style={{ padding: "11px 13px", fontWeight: 700, color: RED }}>{fmtF(r.remaining)}</td>
                    <td style={{ padding: "11px 13px", minWidth: 120 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <div style={{ flex: 1 }}>
                          <PBar value={r.achievement} max={r.target.daily} height={6} color={completionClr} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 800, color: completionClr, whiteSpace: "nowrap" }}>
                          {r.pctVal}%
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      <Badge text={r.orders} color="blue" />
                    </td>
                    <td style={{ padding: "11px 13px" }}>
                      <Badge
                        text={r.rating}
                        color={r.rating === "Excellent" ? "green" : r.rating === "Good" ? "gold" : r.rating === "Average" ? "yellow" : "red"}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {rows.length > 0 && (
              <tfoot style={{ background: "#fafafa", borderTop: `2px solid ${GOLD}22` }}>
                <tr>
                  <td colSpan={5} style={{ padding: "10px 13px", fontWeight: 800, color: BLACK }}>
                    TOTALS ({rows.length} Staff)
                  </td>
                  <td style={{ padding: "10px 13px", fontWeight: 700, color: GRAY }}>
                    {fmtF(rows.reduce((acc, r) => acc + r.target.daily, 0))}
                  </td>
                  <td style={{ padding: "10px 13px", fontWeight: 900, color: GOLD }}>{fmtF(totalSum)}</td>
                  <td style={{ padding: "10px 13px", fontWeight: 700, color: RED }}>
                    {fmtF(rows.reduce((acc, r) => acc + r.remaining, 0))}
                  </td>
                  <td style={{ padding: "10px 13px", fontWeight: 800, color: GOLD }}>{averagePct}% avg</td>
                  <td style={{ padding: "10px 13px", fontWeight: 800, color: BLUE }}>{totalOrders}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Card>
    </div>
  );
}

function PERCENTAGE_COLOR(val: number): string {
  if (val >= 90) return GREEN;
  if (val >= 75) return GOLD;
  return RED;
}
