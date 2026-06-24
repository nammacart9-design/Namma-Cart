import React, { useState, useEffect } from "react";
import { User, Team } from "../types";
import { Card, SecHead, FInput, Btn, Badge, Av, Toast, ToastInfo, GOLDP, GOLD, GOLDL, BLACK, GRAY } from "./UI";
import { fmt, fmtF } from "../utils";

interface TargetsPageProps {
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  teams: Team[];
  setTeams: React.Dispatch<React.SetStateAction<Team[]>>;
}

export function TargetsPage({ users, setUsers, teams, setTeams }: TargetsPageProps) {
  const [toast, setToast] = useState<ToastInfo | null>(null);

  // Global consolidated targets (loaded from localstorage or defaulted)
  const [globalD, setGlobalD] = useState(() => {
    const saved = localStorage.getItem("nammacart_global_target_d");
    return saved ? saved : "435000";
  });
  // Auto compute based on rule: daily * 5 = weekly, daily * 26 = monthly
  const globalW = Number(globalD) * 5;
  const globalM = Number(globalD) * 26;

  // Manage territory inputs locally
  const [teamInputs, setTeamInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    const initInputs: Record<string, string> = {};
    teams.forEach((t) => {
      initInputs[t.id] = String(t.target.daily);
    });
    setTeamInputs(initInputs);
  }, [teams]);

  // Manage individual targets locally
  const [foTargets, setFoTargets] = useState<Record<string, number>>(() => {
    return Object.fromEntries(
      users.filter((u) => u.role === "FO").map((u) => [u.id, u.target.daily])
    );
  });

  const handleSetFOField = (id: string, value: string) => {
    const dVal = Math.max(0, Number(value));
    setFoTargets((prev) => ({
      ...prev,
      [id]: dVal,
    }));
  };

  const handleSaveGlobal = () => {
    const dValue = Math.max(0, Number(globalD));
    localStorage.setItem("nammacart_global_target_d", String(dValue));

    // Propagate target to all teams
    const teamCount = Math.max(1, teams.length);
    const teamDailyTarget = Math.round(dValue / teamCount);

    const updatedTeams = teams.map((t) => ({
      ...t,
      target: {
        daily: teamDailyTarget,
        weekly: teamDailyTarget * 5,
        monthly: teamDailyTarget * 26,
      },
    }));
    setTeams(updatedTeams);

    // Propagate target to FOs: for each team, divide the team target among its FOs
    const updatedUsers = users.map((u) => {
      if (u.role === "FO") {
        const fosInSameTeam = users.filter((x) => x.role === "FO" && x.team === u.team);
        const foCount = Math.max(1, fosInSameTeam.length);
        const foDailyTarget = Math.round(teamDailyTarget / foCount);
        return {
          ...u,
          target: {
            daily: foDailyTarget,
            weekly: foDailyTarget * 5,
            monthly: foDailyTarget * 26,
          },
        };
      }
      return u;
    });
    setUsers(updatedUsers);

    // Update local state inputs so they display correctly
    const newTeamInputs: Record<string, string> = {};
    updatedTeams.forEach((t) => {
      newTeamInputs[t.id] = String(t.target.daily);
    });
    setTeamInputs(newTeamInputs);

    const newFoTargets: Record<string, number> = {};
    updatedUsers.forEach((u) => {
      if (u.role === "FO") {
        newFoTargets[u.id] = u.target.daily;
      }
    });
    setFoTargets(newFoTargets);

    setToast({
      message: `Global target of ${fmtF(dValue)} propagated across all teams (${fmtF(teamDailyTarget)} each) and reps successfully!`,
      type: "success",
    });
  };

  const handleSaveTeamTarget = (teamId: string) => {
    const dValue = Math.max(0, Number(teamInputs[teamId] || 0));
    const targetTeam = teams.find((t) => t.id === teamId);
    if (!targetTeam) return;

    // Update specific team's target
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id === teamId) {
          return {
            ...t,
            target: {
              daily: dValue,
              weekly: dValue * 5,
              monthly: dValue * 26,
            },
          };
        }
        return t;
      })
    );

    // Update FOs belonging ONLY to this specific team!
    const fosInTeam = users.filter((u) => u.role === "FO" && u.team === targetTeam.name);
    const foCount = Math.max(1, fosInTeam.length);
    const foDailyTarget = Math.round(dValue / foCount);

    const updatedUsers = users.map((u) => {
      if (u.role === "FO" && u.team === targetTeam.name) {
        return {
          ...u,
          target: {
            daily: foDailyTarget,
            weekly: foDailyTarget * 5,
            monthly: foDailyTarget * 26,
          },
        };
      }
      return u;
    });
    setUsers(updatedUsers);

    // Sync individual inputs state
    setFoTargets((prev) => {
      const copy = { ...prev };
      updatedUsers.forEach((u) => {
        if (u.role === "FO") {
          copy[u.id] = u.target.daily;
        }
      });
      return copy;
    });

    setToast({
      message: `Team "${targetTeam.name}" target set to ${fmtF(dValue)} and propagated to its ${foCount} reps (${fmtF(foDailyTarget)} each).`,
      type: "success",
    });
  };

  const handleSaveAllFOTargets = () => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.role === "FO" && foTargets[u.id] !== undefined) {
          const dVal = foTargets[u.id];
          return {
            ...u,
            target: {
              daily: dVal,
              weekly: dVal * 5,
              monthly: dVal * 26,
            },
          };
        }
        return u;
      })
    );
    setToast({ message: "All individual representative targets saved!", type: "success" });
  };

  return (
    <div>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 }}>
        {/* Global limits card */}
        <Card gold>
          <SecHead title="🌐 Global Consolidated Benchmarks" />
          <div style={{ marginBottom: 15, padding: 12, background: "rgba(197, 155, 39, 0.05)", borderRadius: 12 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: GOLD }}>RULE APPLIED AUTO-WISE:</span>
            <div style={{ fontSize: 10, color: GRAY, marginTop: 4, lineHeight: 1.4 }}>
              📌 Weekly Target = <b>Daily Target × 5</b>
              <br />
              📌 Monthly Target = <b>Daily Target × 26</b>
            </div>
          </div>

          <FInput
            label="Corporate Daily Target (₹)"
            type="number"
            value={globalD}
            onChange={setGlobalD}
            hint={`Live value: ${fmtF(Number(globalD))}`}
          />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
            <div style={{ background: "#fcfaf2", padding: 10, borderRadius: 8, border: "1px dashed rgba(197, 155, 39, 0.25)" }}>
              <div style={{ fontSize: 9, color: GRAY, fontWeight: 700 }}>WEEKLY (DAILY × 5)</div>
              <div style={{ fontSize: 14, fontWeight: 900, color: GOLD, marginTop: 2 }}>{fmtF(globalW)}</div>
            </div>
            <div style={{ background: "#fcfaf2", padding: 10, borderRadius: 8, border: "1px dashed rgba(197, 155, 39, 0.25)" }}>
              <div style={{ fontSize: 9, color: GRAY, fontWeight: 700 }}>MONTHLY (DAILY × 26)</div>
              <div style={{ fontSize: 14, fontWeight: 900, color: GOLD, marginTop: 2 }}>{fmtF(globalM)}</div>
            </div>
          </div>
          <Btn onClick={handleSaveGlobal} fullWidth>
            💾 Update Global Targets
          </Btn>
        </Card>

        {/* Territory targets */}
        <Card>
          <SecHead title="🏢 Regional Team Targets" />
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {teams.map((team) => {
              const currentInputVal = teamInputs[team.id] || String(team.target.daily);
              const calculatedW = Number(currentInputVal) * 5;
              const calculatedM = Number(currentInputVal) * 26;

              return (
                <div
                  key={team.id}
                  style={{
                    padding: 16,
                    background: GOLDP,
                    borderRadius: 12,
                    border: `1.5px solid rgba(197, 155, 39, 0.25)`,
                  }}
                >
                  <div style={{ fontWeight: 800, color: BLACK, marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 14 }}>Team {team.name} ({team.code})</span>
                    <Badge text="Managed Team" color="gold" />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
                    <div>
                      <div style={{ fontSize: 9, color: GRAY, fontWeight: 700, marginBottom: 4 }}>DAILY TARGET (₹)</div>
                      <input
                        type="number"
                        value={currentInputVal}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTeamInputs((prev) => ({ ...prev, [team.id]: val }));
                        }}
                        style={{
                          width: "100%",
                          border: `1px solid rgba(197, 155, 39, 0.35)`,
                          borderRadius: 8,
                          padding: "6px 10px",
                          fontSize: 13,
                          background: "#FFFFFF",
                          color: BLACK,
                          boxSizing: "border-box",
                          outline: "none",
                        }}
                      />
                    </div>
                    <div>
                      <div style={{ fontSize: 9, color: GRAY, fontWeight: 700, marginBottom: 4 }}>WEEKLY (x5)</div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: GOLD, marginTop: 8 }}>{fmt(calculatedW)}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 9, color: GRAY, fontWeight: 700, marginBottom: 4 }}>MONTHLY (x26)</div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: GOLD, marginTop: 8 }}>{fmt(calculatedM)}</div>
                    </div>
                  </div>
                  <Btn size="sm" onClick={() => handleSaveTeamTarget(team.id)}>
                    💾 Save Team Target
                  </Btn>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Individual target quotas */}
        <Card>
          <SecHead title="👤 Rep Quotas">
            <Btn size="sm" onClick={handleSaveAllFOTargets}>
              💾 Save All Quotas
            </Btn>
          </SecHead>
          <div style={{ maxHeight: 460, overflowY: "auto", paddingRight: 6 }}>
            {users
              .filter((u) => u.role === "FO")
              .map((u) => {
                const curDaily = foTargets[u.id] !== undefined ? foTargets[u.id] : u.target.daily;
                const calW = curDaily * 5;
                const calM = curDaily * 26;

                return (
                  <div
                    key={u.id}
                    style={{
                      marginBottom: 14,
                      padding: 12,
                      background: "#FFFFFF",
                      borderRadius: 12,
                      border: "1px solid rgba(197, 155, 39, 0.15)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                      <Av name={u.name} size={32} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700, color: BLACK, fontSize: 13 }}>{u.name}</div>
                        <div style={{ fontSize: 10, color: GRAY }}>
                          ID: {u.empId} · territory: {u.team}
                        </div>
                      </div>
                      <Badge text={u.status} color={u.status === "Active" ? "green" : "red"} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 10 }}>
                      <div>
                        <div style={{ fontSize: 9, color: GRAY, fontWeight: 700, marginBottom: 4 }}>DAILY VALUE (₹)</div>
                        <input
                          type="number"
                          value={curDaily}
                          onChange={(e) => handleSetFOField(u.id, e.target.value)}
                          style={{
                            width: "100%",
                            border: `1px solid rgba(197, 155, 39, 0.35)`,
                            borderRadius: 8,
                            padding: "6px 8px",
                            fontSize: 12,
                            background: "#FFFFFF",
                            color: BLACK,
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: 9, color: GRAY, fontWeight: 700, marginBottom: 4 }}>WEEKLY (x5)</div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: GOLD, marginTop: 8 }}>{fmt(calW)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 9, color: GRAY, fontWeight: 700, marginBottom: 4 }}>MONTHLY (x26)</div>
                        <div style={{ fontSize: 12, fontWeight: 800, color: GOLD, marginTop: 8 }}>{fmt(calM)}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </Card>
      </div>
    </div>
  );
}
