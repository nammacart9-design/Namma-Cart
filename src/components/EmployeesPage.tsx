import React, { useState } from "react";
import { User, Team } from "../types";
import {
  Card,
  SecHead,
  KPI,
  Btn,
  CallBtn,
  FInput,
  Badge,
  Av,
  Modal,
  GOLD,
  GOLDP,
  BLACK,
  GRAY,
  GREEN,
  RED,
  BLUE,
  PURPLE,
} from "./UI";
import { doDownloadCSV, doPrint, fmtF } from "../utils";
import { INIT_TEAMS } from "../data";

interface EmployeesPageProps {
  cu: User;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  teams?: Team[];
}

export function EmployeesPage({ cu, users, setUsers, teams }: EmployeesPageProps) {
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [editU, setEditU] = useState<User | null>(null);
  const [viewU, setViewU] = useState<User | null>(null);
  const [teamFilter, setTeamFilter] = useState("All Teams");

  const activeTeamsList = teams || INIT_TEAMS;

  const blank: User = {
    id: "",
    name: "",
    empId: "",
    mobile: "98",
    email: "",
    username: "",
    password: "admin123",
    role: "FO",
    team: "North Bangalore",
    status: "Active",
    joiningDate: new Date().toISOString().substring(0, 10),
    manager: "Priya Sharma",
    target: { daily: 80000, weekly: 480000, monthly: 2100000 },
  };

  const [form, setForm] = useState<User>(blank);

  const F = <K extends keyof User>(k: K, v: User[K]) => {
    setForm((p) => ({ ...p, [k]: v }));
  };

  // Scope user visibility: Admins see everything, TLs see their team members
  const baseVisible = cu.role === "Admin" ? users : users.filter((u) => u.team === cu.team);

  const visible = teamFilter === "All Teams"
    ? baseVisible
    : baseVisible.filter((u) => u.team === teamFilter);

  const filtered = visible.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.empId.toLowerCase().includes(search.toLowerCase()) ||
      u.role.toLowerCase().includes(search.toLowerCase())
  );

  const handleSaveUser = () => {
    if (!form.name.trim() || !form.empId.trim() || !form.email.trim() || !form.username.trim()) {
      alert("Please complete all required fields.");
      return;
    }

    if (editU) {
      setUsers((prev) => prev.map((u) => (u.id === editU.id ? { ...u, ...form } : u)));
      setEditU(null);
    } else {
      setUsers((prev) => [
        ...prev,
        {
          ...form,
          id: "u" + Date.now(),
        },
      ]);
      setShowAdd(false);
    }
    setForm(blank);
  };

  const toggleStatus = (target: User) => {
    if (cu.role !== "Admin") {
      alert("Access Denied: Only Administrators can toggle employee status.");
      return;
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === target.id ? { ...u, status: u.status === "Active" ? "Inactive" : "Active" } : u
      )
    );
  };

  const deleteUser = (target: User) => {
    if (cu.role !== "Admin") {
      alert("Access Denied: Only Administrators can delete staff memberships.");
      return;
    }
    if (window.confirm(`Are you absolutely sure you want to delete ${target.name}?`)) {
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
    }
  };

  const handleExportCSV = () => {
    const records = filtered.map((u) => ({
      Name: u.name,
      ID: u.empId,
      Role: u.role,
      Territory: u.team,
      Mobile: u.mobile,
      Email: u.email,
      Joined: u.joiningDate,
      Status: u.status,
    }));
    doDownloadCSV(records, `staff_directory_${teamFilter.toLowerCase().replace(/ /g, "_")}.csv`);
  };

  const handleExportPDF = () => {
    const tableHTML = `
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Employee ID</th>
            <th>Role</th>
            <th>Team</th>
            <th>Mobile</th>
            <th>Email</th>
            <th>Joined</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.map((u) => `
            <tr>
              <td>${u.name}</td>
              <td>${u.empId}</td>
              <td><b>${u.role}</b></td>
              <td>${u.team}</td>
              <td>${u.mobile}</td>
              <td>${u.email}</td>
              <td>${u.joiningDate}</td>
              <td><span class="${u.status === "Active" ? "g" : "r"}">${u.status}</span></td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
    doPrint(`Staff Directory - ${teamFilter}`, tableHTML);
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
        {/* Search input */}
        <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
          <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: GRAY }}>
            🔍
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff members, employee ID, role..."
            style={{
              width: "100%",
              border: "1px solid rgba(197, 155, 39, 0.25)",
              borderRadius: 10,
              padding: "9px 12px 9px 34px",
              fontSize: 13,
              boxSizing: "border-box",
              background: "#FFFFFF",
              color: BLACK,
              outline: "none",
            }}
          />
        </div>

        {/* Admin overall team-wise select dropdown filter */}
        {cu.role === "Admin" && (
          <div style={{ minWidth: 180 }}>
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              style={{
                width: "100%",
                background: "#FFFFFF",
                border: "1px solid rgba(197, 155, 39, 0.25)",
                borderRadius: 10,
                padding: "9px 12px",
                fontSize: 13,
                color: BLACK,
                outline: "none",
              }}
            >
              <option value="All Teams">🌍 All Teams (Overall)</option>
              {activeTeamsList.map((t) => (
                <option key={t.name} value={t.name}>
                  👥 Team {t.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {cu.role === "Admin" && (
          <Btn
            onClick={() => {
              setForm(blank);
              setShowAdd(true);
            }}
          >
            ➕ Add Staff Member
          </Btn>
        )}

        <Btn variant="outline" onClick={handleExportCSV}>
          📥 Export CSV (Team-wise)
        </Btn>

        <Btn variant="outline" onClick={handleExportPDF}>
          📄 Export PDF/Print
        </Btn>
      </div>

      {/* Numerical summaries */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 12, marginBottom: 16 }}>
        <KPI label="Total Queried" value={filtered.length} icon="👥" />
        <KPI label="Admins count" value={filtered.filter((u) => u.role === "Admin").length} color={PURPLE} icon="🛡️" />
        <KPI label="Team Leaders" value={filtered.filter((u) => u.role === "TL").length} color={BLUE} icon="👑" />
        <KPI label="Field Sales" value={filtered.filter((u) => u.role === "FO").length} color={GOLD} icon="🏃" />
        <KPI label="Active Status" value={filtered.filter((u) => u.status === "Active").length} color={GREEN} icon="✅" />
        <KPI label="Inactive Status" value={filtered.filter((u) => u.status === "Inactive").length} color={RED} icon="⛔" />
      </div>

      {/* Directory table */}
      <Card>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 780 }}>
            <thead style={{ background: GOLDP }}>
              <tr>
                {["Employee Profile", "Staff ID", "Role Badge", "Regional Territory", "Mobile", "Corporate Email", "Date Joined", "Status", "Actions"].map((h) => (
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
              {filtered.map((u) => (
                <tr key={u.id} style={{ borderBottom: "1px solid #f9fafb" }}>
                  <td style={{ padding: "11px 13px" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <Av name={u.name} size={34} />
                      <div>
                        <div style={{ fontWeight: 700, color: BLACK, fontSize: 13 }}>{u.name}</div>
                        <div style={{ fontSize: 10, color: GRAY }}>@{u.username}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "11px 13px", color: GOLD, fontWeight: 800, fontSize: 12 }}>{u.empId}</td>
                  <td style={{ padding: "11px 13px" }}>
                    <Badge text={u.role} color={u.role === "Admin" ? "gold" : u.role === "TL" ? "blue" : "gray"} />
                  </td>
                  <td style={{ padding: "11px 13px", color: GRAY, fontSize: 12 }}>{u.team}</td>
                  <td style={{ padding: "11px 13px" }}>
                    <CallBtn mobile={u.mobile} label={u.mobile} />
                  </td>
                  <td style={{ padding: "11px 13px", color: GRAY, fontSize: 12 }}>{u.email}</td>
                  <td style={{ padding: "11px 13px", color: GRAY, fontSize: 11 }}>{u.joiningDate}</td>
                  <td style={{ padding: "11px 13px" }}>
                    <Badge text={u.status} color={u.status === "Active" ? "green" : "red"} />
                  </td>
                  <td style={{ padding: "11px 13px" }}>
                    <div style={{ display: "flex", gap: 5 }}>
                      <button
                        onClick={() => setViewU(u)}
                        title="View Detailed Profile"
                        style={{
                          background: "#dbeafe",
                          color: BLUE,
                          border: "none",
                          borderRadius: 7,
                          padding: "4px 9px",
                          fontSize: 11,
                          cursor: "pointer",
                          fontWeight: 700,
                        }}
                      >
                        👁️
                      </button>
                      {cu.role === "Admin" && (
                        <>
                          <button
                            onClick={() => {
                              setForm({ ...u });
                              setEditU(u);
                            }}
                            title="Edit Profile"
                            style={{
                              background: GOLDP,
                              color: GOLD,
                              border: "none",
                              borderRadius: 7,
                              padding: "4px 9px",
                              fontSize: 11,
                              cursor: "pointer",
                              fontWeight: 700,
                            }}
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => toggleStatus(u)}
                            title="Toggle Status Lock"
                            style={{
                              background: u.status === "Active" ? "#fef3c7" : "#d1fae5",
                              color: u.status === "Active" ? "#92400e" : "#065f46",
                              border: "none",
                              borderRadius: 7,
                              padding: "4px 9px",
                              fontSize: 11,
                              cursor: "pointer",
                              fontWeight: 700,
                            }}
                          >
                            {u.status === "Active" ? "🔏 Lock" : "🔓 Act"}
                          </button>
                          <button
                            onClick={() => deleteUser(u)}
                            title="Delete User"
                            style={{
                              background: "#fee2e2",
                              color: RED,
                              border: "none",
                              borderRadius: 7,
                              padding: "4px 9px",
                              fontSize: 11,
                              cursor: "pointer",
                              fontWeight: 700,
                            }}
                          >
                            🗑️
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Edit Form Modal Overlay */}
      <Modal
        open={showAdd || !!editU}
        onClose={() => {
          setShowAdd(false);
          setEditU(null);
          setForm(blank);
        }}
        title={editU ? `✏️ Edit Profile: ${editU.name}` : "➕ Register New Staff Member"}
      >
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
            <FInput label="First/Last Name" value={form.name} onChange={(v) => F("name", v)} required />
            <FInput label="Employee ID code" value={form.empId} onChange={(v) => F("empId", v)} required placeholder="NC00X" />
            <FInput label="Mobile Call Number" value={form.mobile} onChange={(v) => F("mobile", v)} required placeholder="98XXXXXXXX" />
            <FInput label="Corporate Email" value={form.email} onChange={(v) => F("email", v)} type="email" required placeholder="name@nammacart.com" />
            <FInput label="Portal Username" value={form.username} onChange={(v) => F("username", v)} required />
            <FInput label="Portal Password" value={form.password || ""} onChange={(v) => F("password", v)} type="password" required />
            <FInput
              label="Functional Role"
              value={form.role}
              onChange={(v) => F("role", v as any)}
              type="select"
              options={["Admin", "TL", "FO"]}
            />
            <FInput
              label="Assigned Territory Group"
              value={form.team}
              onChange={(v) => F("team", v)}
              type="select"
              options={["Management", ...activeTeamsList.map((t) => t.name)]}
            />
            <FInput label="Incharge supervisor" value={form.manager} onChange={(v) => F("manager", v)} placeholder="Supervisor name..." />
            <FInput label="Staff joining Date" value={form.joiningDate} onChange={(v) => F("joiningDate", v)} type="date" />
          </div>
          <FInput
            label="Inital active Status"
            value={form.status}
            onChange={(v) => F("status", v as any)}
            type="select"
            options={["Active", "Inactive"]}
          />
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 10 }}>
            <Btn
              variant="ghost"
              onClick={() => {
                setShowAdd(false);
                setEditU(null);
                setForm(blank);
              }}
            >
              Cancel
            </Btn>
            <Btn onClick={handleSaveUser}>Save staff Card</Btn>
          </div>
        </div>
      </Modal>

      {/* Detailed user stats card display overlay */}
      <Modal open={!!viewU} onClose={() => setViewU(null)} title="👤 Sales Staff Profile Card">
        {viewU && (
          <div>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <Av name={viewU.name} size={64} />
              <div style={{ fontSize: 20, fontWeight: 900, color: BLACK, marginTop: 10 }}>{viewU.name}</div>
              <div style={{ marginTop: 6 }}>
                <Badge text={viewU.role} color={viewU.role === "Admin" ? "gold" : viewU.role === "TL" ? "blue" : "gray"} />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {[
                ["Employee ID", viewU.empId],
                ["Division Territory", viewU.team],
                ["Call Number", viewU.mobile],
                ["Email Inbox", viewU.email],
                ["Supervisor lead", viewU.manager || "—"],
                ["Date Joined", viewU.joiningDate],
                ["Roster Account Status", viewU.status],
                ["Daily billing quota", fmtF(viewU.target?.daily || 0)],
                ["Weekly billing quota", fmtF(viewU.target?.weekly || 0)],
                ["Monthly billing quota", fmtF(viewU.target?.monthly || 0)],
              ].map(([k, v]) => (
                <div key={k} style={{ padding: "10px 12px", background: "#fafafa", borderRadius: 10 }}>
                  <div style={{ fontSize: 9, color: GRAY, fontWeight: 700, textTransform: "uppercase" }}>{k}</div>
                  <div style={{ fontSize:13, fontWeight: 700, color: BLACK, marginTop: 2 }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <CallBtn mobile={viewU.mobile} label={`Call ${viewU.name.split(" ")[0]}`} />
              <a
                href={`mailto:${viewU.email}`}
                style={{
                  background: `linear-gradient(135deg, ${BLUE}, #2563eb)`,
                  color: "#fff",
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "8px 16px",
                  boxShadow: `0 3px 10px ${BLUE}33`,
                }}
              >
                ✉️ corporate Email
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
