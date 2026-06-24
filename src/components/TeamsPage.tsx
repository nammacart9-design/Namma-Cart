import React, { useState } from "react";
import { User, Sale, Team } from "../types";
import { 
  Card, 
  SecHead, 
  Btn, 
  CallBtn, 
  FInput, 
  Badge, 
  Av, 
  PBar, 
  Modal, 
  GOLD, 
  GOLDP, 
  BLACK, 
  GRAY, 
  GREEN, 
  RED, 
  BLUE 
} from "./UI";
import { 
  fmt, 
  pct, 
  doDownloadCSV, 
  getRelativeDates 
} from "../utils";
import { 
  dbSaveUser, 
  dbSaveSale 
} from "../firebase";

interface TeamsPageProps {
  sales: Sale[];
  users: User[];
  teams: Team[];
  setTeams: React.Dispatch<React.SetStateAction<Team[]>>;
}

export function TeamsPage({ sales, users, teams, setTeams }: TeamsPageProps) {
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [showAddTeamModal, setShowAddTeamModal] = useState(false);
  const { TODAY, MONTH_START } = getRelativeDates();

  // Form states for creating a new team
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamCode, setNewTeamCode] = useState("");
  const [newTeamTlId, setNewTeamTlId] = useState("");
  const [newTeamAreas, setNewTeamAreas] = useState("");

  // Rename/Target Modal States
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editAreas, setEditAreas] = useState("");
  const [editDailyTarget, setEditDailyTarget] = useState("");

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim() || !newTeamCode.trim()) {
      alert("Please complete the required details.");
      return;
    }

    const dailyTarget = 150000;
    const newTeamObj: Team = {
      id: "t" + Date.now(),
      name: newTeamName.trim(),
      code: newTeamCode.toUpperCase().trim(),
      tlId: newTeamTlId || (users.find(u => u.role === "TL")?.id || ""),
      target: {
        daily: dailyTarget,
        weekly: dailyTarget * 5,
        monthly: dailyTarget * 26
      },
      areas: newTeamAreas.trim() || "General covered region",
    };

    // Save to Firestore and local state (updates state through interceptor which saves to Firestore)
    setTeams((prev) => [...prev, newTeamObj]);
    
    alert(`Territory Team "${newTeamName}" registered successfully!`);
    setShowAddTeamModal(false);
    setNewTeamName("");
    setNewTeamCode("");
    setNewTeamTlId("");
    setNewTeamAreas("");
  };

  const handleOpenEditModal = (team: Team) => {
    setEditingTeam(team);
    setEditName(team.name);
    setEditCode(team.code);
    setEditAreas(team.areas);
    setEditDailyTarget(String(team.target.daily));
  };

  const handleSaveTeamEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam) return;

    const oldName = editingTeam.name;
    const newName = editName.trim();
    const newDaily = Number(editDailyTarget);

    if (!newName || !editCode.trim() || isNaN(newDaily) || newDaily <= 0) {
      alert("Please enter valid details.");
      return;
    }

    const updatedTeam: Team = {
      ...editingTeam,
      name: newName,
      code: editCode.toUpperCase().trim(),
      areas: editAreas.trim(),
      target: {
        daily: newDaily,
        weekly: newDaily * 5,
        monthly: newDaily * 26
      }
    };

    // 1. Save updated Team to local state (which automatically updates Firestore via the App's interceptor)
    setTeams((prev) => prev.map((t) => (t.id === editingTeam.id ? updatedTeam : t)));

    // 2. Cascade Rename: Update all users belonging to old team name
    if (oldName !== newName) {
      const affectedUsers = users.filter(u => u.team === oldName);
      for (const u of affectedUsers) {
        await dbSaveUser({
          ...u,
          team: newName
        });
      }

      // 3. Cascade Rename: Update all sales belonging to old team name
      const affectedSales = sales.filter(s => s.teamName === oldName);
      for (const s of affectedSales) {
        await dbSaveSale({
          ...s,
          teamName: newName
        });
      }
    }

    alert(`Territory Team and its resources updated successfully!`);
    setEditingTeam(null);
  };

  const handleDeleteTeamClick = async (team: Team) => {
    const doubleConfirmed = window.confirm(
      `⚠️ WARNING: Deleting team "${team.name}" will remove this territory from the list.\n` +
      `Are you absolutely sure you want to proceed? This cannot be undone.`
    );
    if (doubleConfirmed) {
      // Delete team using setTeams state hook to trigger Firestore deletion and instant UI update
      setTeams((prev) => prev.filter((t) => t.id !== team.id));
      alert(`Territory Team "${team.name}" deleted successfully.`);
    }
  };

  // Quick Action: Set targets for ALL teams simultaneously
  const handleSetGlobalTargets = async () => {
    const amtStr = window.prompt("Enter new Daily Target amount for ALL teams (e.g. 200000):");
    if (!amtStr) return;
    const amount = Number(amtStr);
    if (isNaN(amount) || amount <= 0) {
      alert("Invalid target amount.");
      return;
    }

    const confirmed = window.confirm(`Update Daily Target for ALL ${teams.length} teams to ₹${amount.toLocaleString("en-IN")}?`);
    if (confirmed) {
      const updated = teams.map((team) => ({
        ...team,
        target: {
          daily: amount,
          weekly: amount * 5,
          monthly: amount * 26
        }
      }));
      setTeams(updated);
      alert("Successfully updated targets for all teams!");
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <Btn variant="outline" onClick={handleSetGlobalTargets}>🎯 Set Target For All Teams</Btn>
        </div>
        <Btn onClick={() => setShowAddTeamModal(true)}>＋ Create Territory Team</Btn>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 20 }}>
        {teams.map((team) => {
          const managerUser = users.find((u) => u.id === team.tlId);
          const teamFOs = users.filter((u) => u.role === "FO" && u.team === team.name);

          // Calculate team metrics
          const todayS = sales.filter((s) => s.teamName === team.name && s.date === TODAY);
          const monthS = sales.filter((s) => s.teamName === team.name && s.date >= MONTH_START);

          const todayV = todayS.reduce((acc, s) => acc + s.invoiceValue, 0);
          const monthV = monthS.reduce((acc, s) => acc + s.invoiceValue, 0);

          const achPct = Number(pct(todayV, team.target.daily));
          const isExpanded = expandedTeamId === team.id;

          const handleExportTeamSales = () => {
            const teamSales = sales
              .filter((s) => s.teamName === team.name && s.date === TODAY)
              .map((s) => ({
                Order: s.orderId,
                Shop: s.shopName,
                Value: s.invoiceValue,
                By: s.userName,
                Time: s.time,
              }));
            doDownloadCSV(teamSales, `${team.code}_today_revenue.csv`);
          };

          return (
            <div
              key={team.id}
              style={{
                background: "#FFFFFF",
                borderRadius: 20,
                border: "1px solid rgba(197, 155, 39, 0.22)",
                boxShadow: "0 10px 30px rgba(197, 155, 39, 0.05)",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {/* Card supervisor header - white & gold theme */}
              <div style={{ background: "linear-gradient(135deg, #fdfbf7 0%, #f7f2df 100%)", padding: "20px 22px", borderBottom: "1.5px solid rgba(197, 155, 39, 0.15)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ color: GOLD, fontSize: 10, fontWeight: 800, letterSpacing: 1.5, textTransform: "uppercase" }}>
                      TERRITORY · {team.code}
                    </div>
                    <div style={{ color: BLACK, fontSize: 19, fontWeight: 900, marginTop: 3 }}>Team {team.name}</div>
                    <div style={{ color: "#6b7280", fontSize: 11, marginTop: 2 }}>Areas: {team.areas}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 24, fontWeight: 900, color: achPct >= 75 ? GREEN : RED }}>
                      {achPct}%
                    </div>
                    <div style={{ color: GRAY, fontSize: 9, textTransform: "uppercase", fontWeight: 700 }}>Today</div>
                  </div>
                </div>

                {managerUser && (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14 }}>
                    <Av name={managerUser.name} size={30} />
                    <div>
                      <div style={{ color: BLACK, fontSize: 12, fontWeight: 700 }}>TL: {managerUser.name}</div>
                      <div style={{ color: "#6b7280", fontSize: 10 }}>Incharge: {managerUser.mobile}</div>
                    </div>
                    <div style={{ marginLeft: "auto" }}>
                      <CallBtn mobile={managerUser.mobile} label="Call Leader" />
                    </div>
                  </div>
                )}
              </div>

              {/* Sub contents */}
              <div style={{ padding: 20, flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
                  {[
                    ["Daily Target", fmt(team.target.daily)],
                    ["Today Actual", fmt(todayV)],
                    ["Monthly Accum", fmt(monthV)],
                  ].map(([label, value]) => (
                    <div key={label} style={{ padding: "8px 10px", background: "#fcfcfc", border: "1px solid rgba(197, 155, 39, 0.1)", borderRadius: 10, textAlign: "center" }}>
                      <div style={{ fontSize: 9, color: GRAY, fontWeight: 700, textTransform: "uppercase" }}>{label}</div>
                      <div style={{ fontSize: 13, fontWeight: 900, color: BLACK, marginTop: 2 }}>{value}</div>
                    </div>
                  ))}
                </div>

                <div style={{ flex: 1 }}>
                  <PBar value={todayV} max={team.target.daily} color={achPct < 75 ? RED : GOLD} showLabel />
                </div>

                <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                  <button
                    onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}
                    style={{
                      flex: 1,
                      background: GOLDP,
                      color: GOLD,
                      border: `1.5px solid rgba(197, 155, 39, 0.25)`,
                      borderRadius: 8,
                      padding: "7px",
                      fontSize: 12,
                      cursor: "pointer",
                      fontWeight: 700,
                      outline: "none",
                    }}
                  >
                    {isExpanded ? "▲ Hide members" : `▼ List checkins (${teamFOs.length} FOs)`}
                  </button>
                  <Btn size="sm" variant="outline" onClick={handleExportTeamSales}>
                    📥 Export
                  </Btn>
                </div>

                {/* Edit & Delete Territory Buttons */}
                <div style={{ display: "flex", gap: 8, marginTop: 10, borderTop: "1px solid #f1f5f9", paddingTop: 10 }}>
                  <button
                    onClick={() => handleOpenEditModal(team)}
                    style={{
                      flex: 1,
                      background: "#eff6ff",
                      color: BLUE,
                      border: "1px solid #bfdbfe",
                      borderRadius: 8,
                      padding: "6px",
                      fontSize: 11,
                      cursor: "pointer",
                      fontWeight: 700,
                    }}
                  >
                    ✏️ Edit / Set Targets
                  </button>
                  <button
                    onClick={() => handleDeleteTeamClick(team)}
                    style={{
                      background: "#fef2f2",
                      color: RED,
                      border: "1px solid #fecaca",
                      borderRadius: 8,
                      padding: "6px 12px",
                      fontSize: 11,
                      cursor: "pointer",
                      fontWeight: 700,
                    }}
                  >
                    🗑️ Delete
                  </button>
                </div>

                {/* Collapsible FO directory list */}
                {isExpanded && (
                  <div style={{ marginTop: 12, borderTop: "1px solid rgba(197, 155, 39, 0.15)", paddingTop: 12 }}>
                    {teamFOs.map((fo) => {
                      const foSalesToday = sales.filter((s) => s.userId === fo.id && s.date === TODAY);
                      const foTodayVal = foSalesToday.reduce((acc, s) => acc + s.invoiceValue, 0);
                      const foPctVal = Number(pct(foTodayVal, fo.target.daily));

                      return (
                        <div
                          key={fo.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            marginBottom: 10,
                            padding: "8px 10px",
                            background: "#FAFAFA",
                            border: "1px solid rgba(197, 155, 39, 0.1)",
                            borderRadius: 10,
                          }}
                        >
                          <Av name={fo.name} size={30} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 700, color: BLACK, fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {fo.name}
                            </div>
                            <PBar value={foTodayVal} max={fo.target.daily} height={5} color={foPctVal >= 75 ? GOLD : RED} />
                          </div>
                          <div style={{ textAlign: "right", flexShrink: 0 }}>
                            <div style={{ fontSize: 11, fontWeight: 800, color: foPctVal >= 75 ? GOLD : RED }}>{foPctVal}%</div>
                            <div style={{ fontSize: 9, color: GRAY }}>{fmt(foTodayVal)}</div>
                          </div>
                          <CallBtn mobile={fo.mobile} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE TEAM MODAL */}
      <Modal open={showAddTeamModal} onClose={() => setShowAddTeamModal(false)} title="🏢 Add New Territory Division">
        <form onSubmit={handleCreateTeam}>
          <FInput
            label="Division / Team Name"
            value={newTeamName}
            onChange={setNewTeamName}
            required
            placeholder="e.g. East Bangalore"
          />
          <FInput
            label="Short Code Prefix"
            value={newTeamCode}
            onChange={setNewTeamCode}
            required
            placeholder="e.g. EBL"
          />
          <FInput
            label="Incharge Team Leader"
            type="select"
            value={newTeamTlId}
            onChange={setNewTeamTlId}
            options={users.filter((u) => u.role === "TL").map((u) => ({ value: u.id, label: u.name }))}
          />
          <FInput
            label="Supermarket and retail areas covered"
            type="textarea"
            value={newTeamAreas}
            onChange={setNewTeamAreas}
            placeholder="Whitefield, KR Puram, Marathahalli, Bellandur..."
          />
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
            <Btn variant="ghost" onClick={() => setShowAddTeamModal(false)}>
              Cancel
            </Btn>
            <Btn>💾 Create Team</Btn>
          </div>
        </form>
      </Modal>

      {/* EDIT / RENAME / TARGET TEAM MODAL */}
      <Modal open={!!editingTeam} onClose={() => setEditingTeam(null)} title="✏️ Edit Territory Team Settings">
        {editingTeam && (
          <form onSubmit={handleSaveTeamEdits}>
            <FInput
              label="Territory Team Name"
              value={editName}
              onChange={setEditName}
              required
              placeholder="e.g. North Bangalore"
            />
            <FInput
              label="Territory Code"
              value={editCode}
              onChange={setEditCode}
              required
              placeholder="e.g. NBL"
            />
            <FInput
              label="Daily Target Quota (₹)"
              type="number"
              value={editDailyTarget}
              onChange={setEditDailyTarget}
              required
              placeholder="e.g. 200000"
            />
            <FInput
              label="Supermarket and retail areas covered"
              type="textarea"
              value={editAreas}
              onChange={setEditAreas}
              placeholder="Hebbal, Jalahalli, Sadashivanagar..."
            />
            
            <div style={{ marginTop: 10, padding: 10, background: "#fff9eb", borderRadius: 8, fontSize: 11, color: "#b45309" }}>
              💡 <b>Cascading Change:</b> Renaming a team will automatically update the Team Name field for all registered employees and historic sales records.
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 14 }}>
              <Btn variant="ghost" onClick={() => setEditingTeam(null)}>
                Cancel
              </Btn>
              <Btn>💾 Save Changes</Btn>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
