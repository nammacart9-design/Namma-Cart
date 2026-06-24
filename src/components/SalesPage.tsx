import React, { useState } from "react";
import { Plus } from "lucide-react";
import { User, Sale, Team } from "../types";
import { DatePill, KPI, Card, Btn, BLACK, GRAY, GREEN, RED, PURPLE, GOLD, GOLDL } from "./UI";
import { SalesTable } from "./SalesTable";
import { AddSaleModal } from "./AddSaleModal";
import { applyDateFilter, fmt, doDownloadCSV, doPrint } from "../utils";
import { INIT_TEAMS } from "../data";

interface SalesPageProps {
  cu: User;
  sales: Sale[];
  setSales: React.Dispatch<React.SetStateAction<Sale[]>>;
  users?: User[];
  teams?: Team[];
}

export function SalesPage({ cu, sales, setSales, users = [], teams = [] }: SalesPageProps) {
  const [filter, setFilter] = useState("Today");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [addOpen, setAddOpen] = useState(false);

  // Filter dropdown state for Team and Salesperson
  const [selTeam, setSelTeam] = useState("All Teams");
  const [selFO, setSelFO] = useState("All FOs");

  // Filter logs down to appropriate access scopes
  const baseScoped =
    cu.role === "FO"
      ? sales.filter((s) => s.userId === cu.id)
      : cu.role === "TL"
      ? sales.filter((s) => s.teamName === cu.team)
      : sales;

  // Apply Team filter if Admin
  const teamFiltered =
    cu.role === "Admin" && selTeam !== "All Teams"
      ? baseScoped.filter((s) => s.teamName === selTeam)
      : baseScoped;

  // Apply FO individual Salesperson filter
  const representativeFiltered =
    selFO !== "All FOs"
      ? teamFiltered.filter((s) => s.userId === selFO)
      : teamFiltered;

  // Apply date filter
  const shown = applyDateFilter(representativeFiltered, filter, from, to);
  const total = shown.reduce((acc, s) => acc + s.invoiceValue, 0);

  const handleEdit = (updated: Sale) => {
    setSales((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleDelete = (deleted: Sale) => {
    setSales((prev) => prev.filter((s) => s.id !== deleted.id));
  };

  const handleAddSale = (sale: Sale) => {
    setSales((prev) => [sale, ...prev]);
  };

  const handleExportCSV = () => {
    const isOverall = selTeam === "All Teams";
    const scopeName = isOverall ? "Overall Company" : `Team ${selTeam}`;

    let dailyT = Number(localStorage.getItem("nammacart_global_target_d") || "435000");
    if (!isOverall) {
      const tMatch = allTeamsList.find((t) => t.name === selTeam);
      if (tMatch) dailyT = tMatch.target.daily;
    }

    let periodTarget = dailyT;
    if (filter === "This Week") periodTarget = dailyT * 5;
    if (filter === "This Month") periodTarget = dailyT * 26;
    if (filter === "Yesterday") periodTarget = dailyT;

    const periodAchieved = total;
    const pctAchieved = periodTarget ? ((periodAchieved / periodTarget) * 100).toFixed(1) : "0.0";
    const reportTime = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    const rows = [
      { Column1: "REPORT TYPE", Column2: "SALES DATA LOG REPORT", Column3: "" },
      { Column1: "SCOPE", Column2: scopeName.toUpperCase(), Column3: "" },
      { Column1: "DATE FILTER", Column2: filter, Column3: "" },
      { Column1: "REPORT DATE/TIME (IST)", Column2: reportTime, Column3: "" },
      { Column1: "", Column2: "", Column3: "" },
      { Column1: "TARGET VS ACHIEVED SUMMARY", Column2: "", Column3: "" },
      { Column1: "Target", Column2: `₹${periodTarget.toLocaleString("en-IN")}`, Column3: "" },
      { Column1: "Achieved", Column2: `₹${periodAchieved.toLocaleString("en-IN")}`, Column3: "" },
      { Column1: "Achievement %", Column2: `${pctAchieved}%`, Column3: "" },
      { Column1: "", Column2: "", Column3: "" },
      { Column1: "DETAILED SALES RECORDS", Column2: "", Column3: "" },
    ];

    shown.forEach((s) => {
      rows.push({
        Column1: `Invoice ID: ${s.orderId}`,
        Column2: `Shop: ${s.shopName} (Pin: ${s.pincode})`,
        Column3: `Rep: ${s.userName} | Team: ${s.teamName} | Value: ₹${s.invoiceValue} | Date: ${s.date} ${s.time} | Status: ${s.status}`,
      });
    });

    doDownloadCSV(rows, `NammaCart_SalesLog_${scopeName.replace(/\s+/g, "_")}_${filter}.csv`);
  };

  const handlePrintPDF = () => {
    const isOverall = selTeam === "All Teams";
    const scopeName = isOverall ? "Overall Company" : `Team ${selTeam}`;

    let dailyT = Number(localStorage.getItem("nammacart_global_target_d") || "435000");
    if (!isOverall) {
      const tMatch = allTeamsList.find((t) => t.name === selTeam);
      if (tMatch) dailyT = tMatch.target.daily;
    }

    let periodTarget = dailyT;
    if (filter === "This Week") periodTarget = dailyT * 5;
    if (filter === "This Month") periodTarget = dailyT * 26;
    if (filter === "Yesterday") periodTarget = dailyT;

    const periodAchieved = total;
    const pctAchieved = periodTarget ? ((periodAchieved / periodTarget) * 100).toFixed(1) : "0.0";
    const reportTime = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

    const summaryHTML = `
      <div style="display: flex; justify-content: space-between; align-items: flex-start; border: 1.5px solid #C9A227; border-radius: 12px; padding: 20px; margin-bottom: 24px; background: #FFFDF5; font-family: sans-serif;">
        <div>
          <h2 style="color: #111; margin: 0 0 10px; font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px;">🎯 Target vs Achieved Performance</h2>
          <div style="display: flex; gap: 30px;">
            <div>
              <div style="font-size: 11px; color: #6B7280; text-transform: uppercase;">Allocated Target</div>
              <div style="font-size: 18px; font-weight: 800; color: #111; margin-top: 4px;">₹${periodTarget.toLocaleString("en-IN")}</div>
            </div>
            <div>
              <div style="font-size: 11px; color: #6B7280; text-transform: uppercase;">Booked Achievement</div>
              <div style="font-size: 18px; font-weight: 800; color: #10B981; margin-top: 4px;">₹${periodAchieved.toLocaleString("en-IN")}</div>
            </div>
            <div>
              <div style="font-size: 11px; color: #6B7280; text-transform: uppercase;">Completion Speed</div>
              <div style="font-size: 18px; font-weight: 800; color: #C9A227; margin-top: 4px;">${pctAchieved}%</div>
            </div>
          </div>
        </div>
        <div style="text-align: right; border-left: 1px dashed rgba(197, 155, 39, 0.3); padding-left: 20px;">
          <div style="font-size: 10px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.5px; font-weight: 700;">Report Details</div>
          <div style="font-size: 12px; font-weight: 700; color: #C9A227; margin-top: 4px;">${scopeName}</div>
          <div style="font-size: 11px; color: #374151; margin-top: 4px;">Filter: <b>${filter}</b></div>
          <div style="font-size: 10px; color: #9CA3AF; margin-top: 8px;">Generated on:</div>
          <div style="font-size: 11px; font-weight: 600; color: #111;">${reportTime} (IST)</div>
        </div>
      </div>
    `;

    let tableRows = "";
    shown.forEach((s) => {
      tableRows += `
        <tr>
          <td style="font-weight: 700;">${s.orderId}</td>
          <td>
            <div><b>${s.shopName}</b></div>
            <div style="font-size: 9px; color: #6B7280; margin-top: 2px;">Pincode: ${s.pincode}</div>
          </td>
          <td>${s.userName}</td>
          <td>${s.teamName}</td>
          <td style="font-weight: 700; color: #111;">₹${s.invoiceValue.toLocaleString("en-IN")}</td>
          <td>${s.date} <span style="font-size: 9px; color: #6B7280;">${s.time}</span></td>
          <td><span style="padding: 3px 6px; border-radius: 4px; font-size: 9px; font-weight: 700; background: ${s.status === "Completed" ? "#D1FAE5" : "#FEF3C7"}; color: ${s.status === "Completed" ? "#065F46" : "#92400E"};">${s.status}</span></td>
        </tr>
      `;
    });

    const tableHTML = `
      ${summaryHTML}
      <h3 style="font-size: 14px; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #111;">Detailed Invoice Records</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr>
            <th style="background: #C9A227; color: #fff; padding: 10px; text-align: left; font-size: 10px;">ORDER ID</th>
            <th style="background: #C9A227; color: #fff; padding: 10px; text-align: left; font-size: 10px;">RETAIL SHOP NAME</th>
            <th style="background: #C9A227; color: #fff; padding: 10px; text-align: left; font-size: 10px;">REPRESENTATIVE</th>
            <th style="background: #C9A227; color: #fff; padding: 10px; text-align: left; font-size: 10px;">TERRITORY</th>
            <th style="background: #C9A227; color: #fff; padding: 10px; text-align: left; font-size: 10px;">INVOICE VALUE</th>
            <th style="background: #C9A227; color: #fff; padding: 10px; text-align: left; font-size: 10px;">DATE & TIME</th>
            <th style="background: #C9A227; color: #fff; padding: 10px; text-align: left; font-size: 10px;">STATUS</th>
          </tr>
        </thead>
        <tbody>
          ${tableRows || '<tr><td colspan="7" style="text-align: center; padding: 20px; color: #9CA3AF;">No records found for the selected criteria.</td></tr>'}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="4" style="text-align: right; font-weight: 800; padding: 12px;">Consolidated Billing Total:</td>
            <td colspan="3" style="font-weight: 800; font-size: 14px; color: #C9A227; padding: 12px;">₹${periodAchieved.toLocaleString("en-IN")}</td>
          </tr>
        </tfoot>
      </table>
    `;

    doPrint(`${scopeName} - Sales Log Report`, tableHTML);
  };

  const allTeamsList = teams.length ? teams : INIT_TEAMS;

  // Dynamic members list for individual filtering based on Selected Team
  const availableFOs = users.filter((u) => {
    if (u.role !== "FO") return false;
    // For TLs, only show members of their team
    if (cu.role === "TL" && u.team !== cu.team) return false;
    // For Admin with selected team, filter FOs of that team
    if (cu.role === "Admin" && selTeam !== "All Teams" && u.team !== selTeam) return false;
    return true;
  });

  return (
    <div>
      <div
        style={{
          display: "flex",
          gap: 12,
          marginBottom: 16,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <DatePill
            filter={filter}
            setFilter={setFilter}
            from={from}
            to={to}
            setFrom={setFrom}
            setTo={setTo}
          />

          {/* Team filter dropdown (Visible only to Admin) */}
          {cu.role === "Admin" && (
            <div style={{ minWidth: 160 }}>
              <select
                value={selTeam}
                onChange={(e) => {
                  setSelTeam(e.target.value);
                  setSelFO("All FOs"); // reset FO selection when team changes
                }}
                style={{
                  width: "100%",
                  background: "#FFFFFF",
                  border: "1px solid rgba(197, 155, 39, 0.25)",
                  borderRadius: 8,
                  padding: "8px 12px",
                  fontSize: 13,
                  color: BLACK,
                  outline: "none",
                }}
              >
                <option value="All Teams">🌍 All Teams</option>
                {allTeamsList.map((t) => (
                  <option key={t.id} value={t.name}>
                    👥 Team {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Individual user filter dropdown (Visible to Admin and TL) */}
          {cu.role !== "FO" && (
            <div style={{ minWidth: 180 }}>
              <select
                value={selFO}
                onChange={(e) => setSelFO(e.target.value)}
                style={{
                  width: "100%",
                  background: "#FFFFFF",
                  border: "1px solid rgba(197, 155, 39, 0.25)",
                  borderRadius: 8,
                  padding: "8px 12px",
                  fontSize: 13,
                  color: BLACK,
                  outline: "none",
                }}
              >
                <option value="All FOs">👤 All Salesperson Representatives</option>
                {availableFOs.map((fo) => (
                  <option key={fo.id} value={fo.id}>
                    🏃 {fo.name} ({fo.empId})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <Btn variant="outline" onClick={handleExportCSV}>📥 Export CSV</Btn>
          <Btn variant="outline" onClick={handlePrintPDF}>🖨️ PDF Report</Btn>
          <button
            onClick={() => setAddOpen(true)}
            style={{
              background: `linear-gradient(135deg, ${GOLD}, ${GOLDL || "#E8C247"})`,
              color: BLACK,
              border: `2.5px solid ${BLACK}`,
              borderRadius: 12,
              padding: "10px 24px",
              fontSize: 14,
              fontWeight: 900,
              cursor: "pointer",
              boxShadow: `0 8px 24px rgba(197, 155, 39, 0.4)`,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              transition: "transform 0.15s, box-shadow 0.15s, background 0.15s",
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = "scale(1.06)";
              e.currentTarget.style.boxShadow = `0 12px 30px rgba(197, 155, 39, 0.6)`;
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = "scale(1)";
              e.currentTarget.style.boxShadow = `0 8px 24px rgba(197, 155, 39, 0.4)`;
            }}
          >
            <Plus size={18} strokeWidth={3} />
            <span>Book New Sale / Log Invoice</span>
          </button>
        </div>
      </div>

      {/* Numerical overview cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 12, marginBottom: 16 }}>
        <KPI label="Cumulative Placements" value={shown.length} icon="📦" />
        <KPI label="Billing Revenue" value={fmt(total)} color={GOLD} icon="💰" />
        <KPI label="Completed placements" value={shown.filter((s) => s.status === "Completed").length} color={GREEN} icon="✅" />
        <KPI label="Pending Placements" value={shown.filter((s) => s.status === "Pending").length} color={RED} icon="⏳" />
        <KPI label="Avg Booking Basket" value={fmt(shown.length ? Math.round(total / shown.length) : 0)} color={PURPLE} icon="📊" />
      </div>

      <Card>
        <SalesTable
          sales={shown}
          currentUser={cu}
          showTeam={cu.role !== "FO"}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      </Card>

      {/* Floating Check-in Trigger */}
      <button
        onClick={() => setAddOpen(true)}
        title="Record New Booking"
        className="fixed right-6 w-14 h-14 rounded-full flex items-center justify-center text-white cursor-pointer transition-all hover:scale-110 active:scale-95 duration-200"
        style={{
          background: `linear-gradient(135deg, ${GOLD}, ${GOLDL || "#E8C247"})`,
          border: "2px solid #FFFFFF",
          boxShadow: `0 8px 30px ${GOLD}77, 0 4px 10px rgba(0,0,0,0.15)`,
          zIndex: 1600, // Positioned above the sticky mobile bottom nav bar (zIndex 1500)
          bottom: "76px", // Perfectly cleared from the 62px mobile bottom navigation bar
          color: BLACK, // High contrast black on gold
        }}
      >
        <Plus size={28} strokeWidth={3} />
      </button>

      <AddSaleModal open={addOpen} onClose={() => setAddOpen(false)} onSave={handleAddSale} currentUser={cu} />
    </div>
  );
}
