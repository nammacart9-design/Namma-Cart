import React, { useState } from "react";
import { User, Sale } from "../types";
import {
  Badge,
  Modal,
  FInput,
  Btn,
  GOLD,
  GOLDP,
  BLACK,
  GRAY,
  BLUE,
  RED,
  GREEN,
} from "./UI";
import { fmt, fmtF, doDownloadCSV, doPrint, getRelativeDates } from "../utils";

interface SalesTableProps {
  sales: Sale[];
  currentUser: User;
  onEdit?: (updated: Sale) => void;
  onDelete?: (deleted: Sale) => void;
  showTeam: boolean;
}

export function SalesTable({ sales, currentUser, onEdit, onDelete, showTeam }: SalesTableProps) {
  const [search, setSearch] = useState("");
  const [editTarget, setEditTarget] = useState<Sale | null>(null);
  const [editForm, setEditForm] = useState<Partial<Sale>>({});
  const [delTarget, setDelTarget] = useState<Sale | null>(null);
  const [viewTarget, setViewTarget] = useState<Sale | null>(null);

  const filtered = sales.filter(
    (s) =>
      s.shopName.toLowerCase().includes(search.toLowerCase()) ||
      s.orderId.toLowerCase().includes(search.toLowerCase()) ||
      s.pincode.includes(search) ||
      (s.userName && s.userName.toLowerCase().includes(search.toLowerCase()))
  );

  const total = filtered.reduce((acc, s) => acc + s.invoiceValue, 0);

  const { TODAY } = getRelativeDates();

  const canEdit = (s: Sale) => {
    if (currentUser.role === "Admin" || currentUser.role === "TL") return true;
    if (currentUser.role === "FO") {
      if (s.userId !== currentUser.id) return false;
      
      const createdMs = Number(s.id.replace("S", ""));
      if (!isNaN(createdMs)) {
        const elapsedMinutes = (Date.now() - createdMs) / 1000 / 60;
        return elapsedMinutes <= 5; // 5 minute lock
      }
      return s.date === TODAY; // fallback
    }
    return false;
  };

  const canDel = () => currentUser.role === "Admin" || currentUser.role === "TL";

  const handleExport = () => {
    const csvRows = filtered.map((s) => ({
      "Order ID": s.orderId,
      "Shop Name": s.shopName,
      "Pincode": s.pincode,
      "Invoice Value": s.invoiceValue,
      Team: s.teamName,
      "Added By": s.userName,
      Date: s.date,
      Time: s.time,
      Status: s.status,
    }));
    doDownloadCSV(csvRows, "nammacart_sales_export.csv");
  };

  const handlePrintReport = () => {
    const rowsHTML = filtered
      .map(
        (s, i) => `<tr>
        <td>${i + 1}</td>
        <td><b>${s.orderId}</b></td>
        <td>${s.shopName}</td>
        <td>${s.pincode}</td>
        <td><b>${fmtF(s.invoiceValue)}</b></td>
        ${showTeam ? `<td>${s.teamName}</td><td>${s.userName}</td>` : ""}
        <td>${s.date}</td>
        <td>${s.time}</td>
        <td><span class="${s.status === "Completed" ? "g" : "y"}">${s.status}</span></td>
      </tr>`
      )
      .join("");

    const footerHTML = `<tfoot>
      <tr>
        <td colspan="${showTeam ? 5 : 3}"><b>TOTAL (${filtered.length} Orders)</b></td>
        <td colspan="2"><b>${fmtF(total)}</b></td>
        <td colspan="4"></td>
      </tr>
    </tfoot>`;

    doPrint(
      "Sales Transaction Report",
      `<table>
        <thead>
          <tr>
            <th>#</th>
            <th>Order ID</th>
            <th>Shop</th>
            <th>Pincode</th>
            <th>Value</th>
            ${showTeam ? "<th>Team</th><th>Added By</th>" : ""}
            <th>Date</th>
            <th>Time</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHTML}
        </tbody>
        ${footerHTML}
      </table>`
    );
  };

  const handleSaveEdit = () => {
    if (onEdit && editTarget) {
      onEdit({
        ...editTarget,
        ...editForm,
        editedAt: new Date().toISOString(),
      } as Sale);
      setEditTarget(null);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ flex: 1, minWidth: 200, position: "relative" }}>
          <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: GRAY }}>
            🔍
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shop, order, pincode, executive..."
            style={{
              width: "100%",
              border: "1.5px solid #e5e7eb",
              borderRadius: 10,
              padding: "9px 12px 9px 34px",
              fontSize: 13,
              boxSizing: "border-box",
              outline: "none",
            }}
          />
        </div>
        <Btn variant="outline" size="sm" onClick={handleExport}>
          📥 CSV
        </Btn>
        <Btn variant="outline" size="sm" onClick={handlePrintReport}>
          🖨️ Print
        </Btn>
        <span style={{ fontSize: 11, color: GRAY, fontWeight: 700 }}>
          {filtered.length} items · {fmt(total)}
        </span>
      </div>

      <div style={{ overflowX: "auto", borderRadius: 14, border: "1px solid rgba(255, 255, 255, 0.12)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: showTeam ? 760 : 580 }}>
          <thead style={{ background: GOLDP }}>
            <tr>
              {["#", "Order ID", "Shop Name", "Pincode", "Value", ...(showTeam ? ["Team", "Added By"] : []), "Date", "Time", "Status", "Actions"].map((h) => (
                <th
                  key={h}
                  style={{
                    padding: "11px 13px",
                    textAlign: "left",
                    fontSize: 10,
                    color: GOLD,
                    textTransform: "uppercase",
                    letterSpacing: 0.6,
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
            {filtered.length === 0 && (
              <tr>
                <td colSpan={20} style={{ padding: 40, textAlign: "center", color: GRAY, fontSize: 13 }}>
                  No transaction records found matching active query.
                </td>
              </tr>
            )}
            {filtered.map((s, i) => (
              <tr
                key={s.id}
                style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.05)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "")}
              >
                <td style={{ padding: "11px 13px", color: GRAY, fontSize: 11 }}>{i + 1}</td>
                <td style={{ padding: "11px 13px", fontWeight: 800, color: GOLD, fontSize: 12 }}>
                  {s.orderId}
                </td>
                <td style={{ padding: "11px 13px", color: BLACK, fontWeight: 600 }}>{s.shopName}</td>
                <td style={{ padding: "11px 13px", color: GRAY, fontSize: 12 }}>{s.pincode}</td>
                <td style={{ padding: "11px 13px", fontWeight: 800, color: BLACK }}>{fmtF(s.invoiceValue)}</td>
                {showTeam && <td style={{ padding: "11px 13px", color: GRAY, fontSize: 12 }}>{s.teamName}</td>}
                {showTeam && <td style={{ padding: "11px 13px", color: BLACK, fontSize: 12 }}>{s.userName}</td>}
                <td style={{ padding: "11px 13px", color: GRAY, fontSize: 11 }}>{s.date}</td>
                <td style={{ padding: "11px 13px", color: GRAY, fontSize: 11 }}>{s.time}</td>
                <td style={{ padding: "11px 13px" }}>
                  <Badge text={s.status} color={s.status === "Completed" ? "green" : "yellow"} />
                </td>
                <td style={{ padding: "11px 13px" }}>
                  <div style={{ display: "flex", gap: 5 }}>
                    <button
                      onClick={() => setViewTarget(s)}
                      title="View GPS & Notes"
                      style={{
                        background: "rgba(99, 102, 241, 0.15)",
                        color: "#818cf8",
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
                    {canEdit(s) && (
                      <button
                        onClick={() => {
                          setEditForm({ ...s });
                          setEditTarget(s);
                        }}
                        title="Edit Invoice"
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
                    )}
                    {canDel() && (
                      <button
                        onClick={() => setDelTarget(s)}
                        title="Delete Sale"
                        style={{
                          background: "rgba(239, 68, 68, 0.15)",
                          color: "#f87171",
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
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          {filtered.length > 0 && (
            <tfoot>
              <tr style={{ background: "rgba(255, 255, 255, 0.04)", borderTop: `1px solid rgba(255, 255, 255, 0.15)` }}>
                <td colSpan={showTeam ? 5 : 3} style={{ padding: "11px 13px", fontWeight: 800, color: BLACK, fontSize: 13 }}>
                  TOTAL ({filtered.length} Orders)
                </td>
                <td colSpan={2} style={{ padding: "11px 13px", fontWeight: 900, color: GOLD, fontSize: 15 }}>
                  {fmtF(total)}
                </td>
                <td colSpan={10} />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* View Detailed Info Modal */}
      <Modal open={!!viewTarget} onClose={() => setViewTarget(null)} title="📦 Transaction Info Card">
        {viewTarget && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
              {[
                ["Order Receipt ID", viewTarget.orderId],
                ["Shop / Retail Outlet", viewTarget.shopName],
                ["Postal Pincode", viewTarget.pincode],
                ["Invoice Amount", fmtF(viewTarget.invoiceValue)],
                ["Regional Team", viewTarget.teamName],
                ["Added by Executive", viewTarget.userName],
                ["Sales Date", viewTarget.date],
                ["Sales Time Stamp", viewTarget.time],
                ["Verification Status", viewTarget.status],
                ["Internal Memo Notes", viewTarget.note || "—"],
              ].map(([k, v]) => (
                <div key={k} style={{ padding: "10px 13px", background: "rgba(255, 255, 255, 0.05)", borderRadius: 10 }}>
                  <div style={{ fontSize: 9, color: GRAY, fontWeight: 700, textTransform: "uppercase", marginBottom: 3 }}>
                    {k}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: BLACK }}>{v}</div>
                </div>
              ))}
            </div>
            {viewTarget.lat && viewTarget.lng && (
              <div
                style={{
                  padding: 12,
                  background: GOLDP,
                  borderRadius: 10,
                  fontSize: 12,
                  color: GRAY,
                  border: `1px solid ${GOLD}22`,
                }}
              >
                📍 Captured GPS coordinates: {viewTarget.lat.toFixed(5)}°N, {viewTarget.lng.toFixed(5)}°E &nbsp;
                <a
                  href={`https://maps.google.com?q=${viewTarget.lat},${viewTarget.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: GOLD, fontWeight: 700, textDecoration: "underline" }}
                >
                  Locate on Google Maps ↗
                </a>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Edit Form Modal */}
      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title="✏️ Modify Booking Invoice">
        {editTarget && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
              <FInput
                label="Order Document ID"
                value={editForm.orderId || ""}
                onChange={(v) => setEditForm((p) => ({ ...p, orderId: v }))}
                required
              />
              <FInput
                label="Pincode"
                value={editForm.pincode || ""}
                onChange={(v) => setEditForm((p) => ({ ...p, pincode: v }))}
                required
              />
            </div>
            <FInput
              label="Retail Shop Name"
              value={editForm.shopName || ""}
              onChange={(v) => setEditForm((p) => ({ ...p, shopName: v }))}
              required
            />
            <FInput
              label="Invoice Total (₹)"
              type="number"
              value={String(editForm.invoiceValue || "")}
              onChange={(v) => setEditForm((p) => ({ ...p, invoiceValue: Number(v) }))}
              required
            />
            <FInput
              label="Status"
              type="select"
              value={editForm.status || "Completed"}
              onChange={(v) => setEditForm((p) => ({ ...p, status: v as any }))}
              options={["Completed", "Pending"]}
            />
            <FInput
              label="Sales Memo / Note"
              type="textarea"
              value={editForm.note || ""}
              onChange={(v) => setEditForm((p) => ({ ...p, note: v }))}
              placeholder="Edit sales remarks..."
            />
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <Btn variant="ghost" onClick={() => setEditTarget(null)}>
                Cancel
              </Btn>
              <Btn onClick={handleSaveEdit}>💾 Update Order</Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal open={!!delTarget} onClose={() => setDelTarget(null)} title="🗑️ Delete Booking" width={400}>
        {delTarget && (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 44, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontWeight: 800, color: BLACK, fontSize: 15, marginBottom: 8 }}>
              Delete {delTarget.orderId}?
            </div>
            <div style={{ fontSize: 13, color: GRAY, marginBottom: 24 }}>
              Are you sure? This will delete booking of <b>{fmtF(delTarget.invoiceValue)}</b> from <b>{delTarget.shopName}</b> completely.
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <Btn variant="ghost" onClick={() => setDelTarget(null)} fullWidth>
                Cancel
              </Btn>
              <Btn
                variant="danger"
                onClick={() => {
                  if (onDelete) onDelete(delTarget);
                  setDelTarget(null);
                }}
                fullWidth
              >
                Confirm Delete
              </Btn>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
