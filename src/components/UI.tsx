import React, { useState, useEffect } from "react";
import { ResponsiveContainer, RadialBarChart, RadialBar } from "recharts";
import { fmt, fmtF, pct } from "../utils";

// Theme constants
export const GOLD = "#C59B27"; // Clean rich elegant gold brass
export const GOLDL = "#E4BF53"; // Light gold
export const GOLDP = "#FDF9F0"; // Cream warm luxury white background
export const BLACK = "#0F172A"; // Rich slate text
export const GRAY = "#57657A"; // Readable medium grey
export const GREEN = "#10B981"; // Fresh emerald green
export const RED = "#EF4444"; // Bold ruby red
export const BLUE = "#3B82F6"; // Vivid clean blue
export const PURPLE = "#8B5CF6"; // Royal violet purple

/* ═══════════════════════════════════════════════════════════
   LIVE CLOCK
═══════════════════════════════════════════════════════════ */
export function LiveClock() {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const dateStr = now.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div style={{ textAlign: "right", lineHeight: 1.3 }}>
      <div style={{ color: GOLD, fontWeight: 900, fontSize: 13, letterSpacing: 0.5 }}>
        {timeStr}
      </div>
      <div style={{ color: GRAY, fontSize: 10, fontWeight: 600 }}>
        {dateStr}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   BADGE
═══════════════════════════════════════════════════════════ */
interface BadgeProps {
  text: string | number;
  color: string;
}

export function Badge({ text, color }: BadgeProps) {
  const MAP: Record<string, { bg: string; fg: string }> = {
    green: { bg: "rgba(16, 185, 129, 0.12)", fg: "#059669" },
    red: { bg: "rgba(239, 68, 68, 0.12)", fg: "#dc2626" },
    yellow: { bg: "rgba(197, 155, 39, 0.12)", fg: "#C59B27" },
    gold: { bg: "rgba(197, 155, 39, 0.12)", fg: "#C59B27" },
    blue: { bg: "rgba(59, 130, 246, 0.12)", fg: "#2563eb" },
    purple: { bg: "rgba(139, 92, 246, 0.12)", fg: "#7c3aed" },
    gray: { bg: "rgba(15, 23, 42, 0.08)", fg: "#475569" },
  };
  const c = MAP[color] || MAP.gray;
  return (
    <span
      style={{
        background: c.bg,
        color: c.fg,
        borderRadius: 20,
        padding: "3px 10px",
        fontSize: 10,
        fontWeight: 800,
        whiteSpace: "nowrap",
        display: "inline-block",
      }}
    >
      {text}
    </span>
  );
}

/* ═══════════════════════════════════════════════════════════
   AVATAR
═══════════════════════════════════════════════════════════ */
interface AvProps {
  name: string;
  size?: number;
}

export function Av({ name, size }: AvProps) {
  const sz = size || 36;
  return (
    <div
      style={{
        width: sz,
        height: sz,
        borderRadius: "50%",
        background: `linear-gradient(135deg, ${GOLD}, ${GOLDL})`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: sz * 0.38,
        fontWeight: 900,
        color: "#1e1b4b",
        flexShrink: 0,
        border: `2px solid rgba(251, 191, 36, 0.4)`,
      }}
    >
      {(name || "?").charAt(0).toUpperCase()}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   KPI
═════════════════════════════════╦══════════════════════════ */
interface KPIProps {
  label: string;
  value: string | number;
  sub?: string | number;
  color?: string;
  icon?: string;
}

export function KPI({ label, value, sub, color, icon }: KPIProps) {
  const c = color || GOLD;
  return (
    <div
      style={{
        background: "rgba(255, 255, 255, 0.03)",
        backdropFilter: "blur(18px)",
        WebkitBackdropFilter: "blur(18px)",
        borderRadius: 16,
        border: `1px solid ${c === GOLD ? "rgba(251, 191, 36, 0.25)" : "rgba(255, 255, 255, 0.12)"}`,
        boxShadow: `0 8px 32px 0 rgba(0, 0, 0, 0.25)`,
        padding: "16px 18px",
        position: "relative",
        overflow: "hidden",
        minWidth: 0,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: `linear-gradient(90deg, ${c}, ${c}55)`,
        }}
      />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 10, color: GRAY, textTransform: "uppercase", letterSpacing: 1, fontWeight: 700 }}>
            {label}
          </div>
          <div style={{ fontSize: 21, fontWeight: 900, color: BLACK, marginTop: 5, lineHeight: 1 }}>
            {value}
          </div>
          {sub && <div style={{ fontSize: 11, color: GRAY, marginTop: 4 }}>{sub}</div>}
        </div>
        {icon && <span style={{ fontSize: 22, opacity: 0.8, flexShrink: 0 }}>{icon}</span>}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   PROGRESS BAR
═══════════════════════════════════════════════════════════ */
interface PBarProps {
  value: number;
  max: number;
  color?: string;
  height?: number;
  showLabel?: boolean;
}

export function PBar({ value, max, color, height, showLabel }: PBarProps) {
  const percentage = Math.round(max ? Math.min((value / max) * 100, 100) : 0);
  const actualPct = max ? ((value / max) * 100).toFixed(1) : "0.0";
  const c = color || GOLD;
  const h = height || 8;
  return (
    <div>
      {showLabel && (
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: GRAY, marginBottom: 4 }}>
          <span>{fmt(value)}</span>
          <span style={{ fontWeight: 700, color: c }}>{actualPct}%</span>
        </div>
      )}
      <div style={{ background: "rgba(15, 23, 42, 0.08)", borderRadius: h, height: h }}>
        <div
          style={{
            width: `${percentage}%`,
            height: "100%",
            background: `linear-gradient(90deg, ${c}, ${c === GOLD ? GOLDL : c})`,
            borderRadius: h,
            transition: "width .7s ease",
          }}
        />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   RING GAUGE
═══════════════════════════════════════════════════════════ */
interface RingGaugeProps {
  value: number;
  max: number;
  label: string;
  size?: number;
}

export function RingGauge({ value, max, label, size }: RingGaugeProps) {
  const sz = size || 160;
  const percentage = Math.round(max ? Math.min((value / max) * 100, 100) : 0);
  const data = [{ value: percentage, fill: GOLD }];
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ position: "relative", display: "inline-block", width: "100%", height: sz }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="65%"
            outerRadius="85%"
            data={data}
            startAngle={210}
            endAngle={-30}
          >
            <RadialBar background={{ fill: "rgba(15, 23, 42, 0.04)" }} dataKey="value" cornerRadius={10} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: sz * 0.13, fontWeight: 900, color: GOLD, lineHeight: 1 }}>
            {percentage}%
          </div>
          <div style={{ fontSize: sz * 0.07, color: GRAY, marginTop: 2 }}>{label}</div>
        </div>
      </div>
      <div style={{ fontSize: 11, color: GRAY, marginTop: -8 }}>
        {fmt(value)} / {fmt(max)}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   CONTAINER CARD
═══════════════════════════════════════════════════════════ */
interface CardProps {
  children: React.ReactNode;
  style?: React.CSSProperties;
  gold?: boolean;
  key?: React.Key;
}

export function Card({ children, style, gold }: CardProps) {
  return (
    <div
      style={{
        background: "#FFFFFF",
        borderRadius: 20,
        border: `1px solid ${gold ? "rgba(197, 155, 39, 0.35)" : "rgba(197, 155, 39, 0.12)"}`,
        boxShadow: "0 4px 20px rgba(15, 23, 42, 0.05)",
        padding: 24,
        color: BLACK,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   SECTION HEADER
═══════════════════════════════════════════════════════════ */
interface SecHeadProps {
  title: string;
  children?: React.ReactNode;
}

export function SecHead({ title, children }: SecHeadProps) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
        flexWrap: "wrap",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            width: 4,
            height: 18,
            background: `linear-gradient(180deg, ${GOLD}, ${GOLDL})`,
            borderRadius: 4,
          }}
        />
        <h2 style={{ fontSize: 15, fontWeight: 800, color: BLACK, margin: 0 }}>{title}</h2>
      </div>
      {children && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {children}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   BUTTON
═══════════════════════════════════════════════════════════ */
interface BtnProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "gold" | "outline" | "ghost" | "danger" | "green" | "blue";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  fullWidth?: boolean;
  type?: "button" | "submit" | "reset";
}

export function Btn({ children, onClick, variant, size, disabled, fullWidth, type = "button" }: BtnProps) {
  const v = variant || "gold";
  const s = size || "md";
  const styles: Record<string, React.CSSProperties> = {
    gold: {
      background: `linear-gradient(135deg, ${GOLD}, ${GOLDL})`,
      color: "#FFFFFF",
      border: "none",
      boxShadow: `0 4px 14px rgba(197, 155, 39, 0.25)`,
    },
    outline: {
      background: "#FFFFFF",
      color: GOLD,
      border: `1.5px solid ${GOLD}`,
      boxShadow: "none",
    },
    ghost: {
      background: "rgba(15, 23, 42, 0.05)",
      color: BLACK,
      border: "1px solid rgba(15, 23, 42, 0.08)",
      boxShadow: "none",
    },
    danger: {
      background: `linear-gradient(135deg, ${RED}, #b91c1c)`,
      color: "#fff",
      border: "none",
      boxShadow: `0 4px 14px rgba(239, 68, 68, 0.2)`,
    },
    green: {
      background: `linear-gradient(135deg, ${GREEN}, #047857)`,
      color: "#fff",
      border: "none",
      boxShadow: `0 4px 14px rgba(16, 185, 129, 0.2)`,
    },
    blue: {
      background: `linear-gradient(135deg, ${BLUE}, #1d4ed8)`,
      color: "#fff",
      border: "none",
      boxShadow: `0 4px 14px rgba(59, 130, 246, 0.2)`,
    },
  };
  const sizes = {
    sm: { padding: "5px 12px", fontSize: 11 },
    md: { padding: "9px 18px", fontSize: 13 },
    lg: { padding: "13px 26px", fontSize: 15 },
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        ...styles[v],
        ...sizes[s],
        borderRadius: 10,
        fontWeight: 700,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        width: fullWidth ? "100%" : "auto",
        letterSpacing: 0.2,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        fontFamily: "inherit",
        transition: "all 0.15s",
      }}
    >
      {children}
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════
   FORM INPUT
═══════════════════════════════════════════════════════════ */
interface FInputProps {
  label?: string;
  value: string;
  onChange: (val: string) => void;
  type?: "text" | "number" | "password" | "select" | "textarea" | "date" | "email";
  required?: boolean;
  placeholder?: string;
  options?: Array<string | { value: string; label: string }>;
  hint?: string;
}

export function FInput({
  label,
  value,
  onChange,
  type,
  required,
  placeholder,
  options,
  hint,
}: FInputProps) {
  const t = type || "text";
  const base: React.CSSProperties = {
    width: "100%",
    border: "1px solid rgba(197, 155, 39, 0.25)",
    borderRadius: 10,
    padding: "10px 13px",
    fontSize: 13,
    color: BLACK,
    background: "#FFFFFF",
    boxSizing: "border-box",
    outline: "none",
    fontFamily: "inherit",
  };
  return (
    <div style={{ marginBottom: 14 }}>
      {label && (
        <label
          style={{
            display: "block",
            fontSize: 11,
            fontWeight: 700,
            color: GRAY,
            marginBottom: 5,
            textTransform: "uppercase",
            letterSpacing: 0.5,
          }}
        >
          {label}
          {required && <span style={{ color: RED }}> *</span>}
        </label>
      )}
      {t === "select" ? (
        <select value={value} onChange={(e) => onChange(e.target.value)} style={base}>
          <option value="" style={{ background: "#FFFFFF", color: BLACK }}>— Select —</option>
          {(options || []).map((o) => {
            const val = typeof o === "object" ? o.value : o;
            const lbl = typeof o === "object" ? o.label : o;
            return (
              <option key={val} value={val} style={{ background: "#FFFFFF", color: BLACK }}>
                {lbl}
              </option>
            );
          })}
        </select>
      ) : t === "textarea" ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ ...base, minHeight: 76, resize: "vertical" }}
          placeholder={placeholder}
        />
      ) : (
        <input
          type={t}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={base}
          placeholder={placeholder}
        />
      )}
      {hint && <div style={{ fontSize: 10, color: GRAY, marginTop: 3 }}>{hint}</div>}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   DIALOG MODAL
═══════════════════════════════════════════════════════════ */
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: number;
}

export function Modal({ open, onClose, title, children, width }: ModalProps) {
  if (!open) return null;
  const w = width || 520;
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.4)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 900,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#FFFFFF",
          borderRadius: 22,
          border: "1px solid rgba(197, 155, 39, 0.25)",
          width: "100%",
          maxWidth: w,
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 10px 40px rgba(15, 23, 42, 0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: "18px 22px 14px",
            borderBottom: "1px solid rgba(0, 0, 0, 0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            background: "#FFFFFF",
            zIndex: 1,
          }}
        >
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: BLACK }}>{title}</h3>
          <button
            onClick={onClose}
            style={{
              background: "rgba(15, 23, 42, 0.05)",
              border: "1px solid rgba(15, 23, 42, 0.08)",
              width: 30,
              height: 30,
              borderRadius: "50%",
              fontSize: 15,
              cursor: "pointer",
              color: GRAY,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ padding: "18px 22px" }}>{children}</div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   TIMED TOAST
═══════════════════════════════════════════════════════════ */
export interface ToastInfo {
  message: string;
  type: "success" | "error" | "info" | "warning";
}

interface ToastProps extends ToastInfo {
  onClose: () => void;
}

export function Toast({ message, type, onClose }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);

  const MAP = {
    success: { bg: "#ecfdf5", bdr: "rgba(16, 185, 129, 0.3)", fg: "#047857", ic: "✅" },
    error: { bg: "#fef2f2", bdr: "rgba(239, 68, 68, 0.3)", fg: "#b91c1c", ic: "❌" },
    info: { bg: "#f0f9ff", bdr: "rgba(59, 130, 246, 0.3)", fg: "#1d4ed8", ic: "ℹ️" },
    warning: { bg: "#fffbeb", bdr: "rgba(197, 155, 39, 0.3)", fg: "#b45309", ic: "⚠️" },
  };
  const c = MAP[type] || MAP.success;
  return (
    <div
      style={{
        position: "fixed",
        top: 76,
        right: 20,
        zIndex: 9999,
        background: c.bg,
        border: `1px solid ${c.bdr}`,
        borderRadius: 14,
        padding: "13px 18px",
        color: c.fg,
        fontSize: 13,
        fontWeight: 600,
        boxShadow: "0 4px 20px rgba(15, 23, 42, 0.08)",
        display: "flex",
        alignItems: "center",
        gap: 10,
        maxWidth: 360,
        animation: "fadeSlide .25s ease",
      }}
    >
      <span style={{ fontSize: 18 }}>{c.ic}</span>
      <span style={{ flex: 1 }}>{message}</span>
      <button
        onClick={onClose}
        style={{ background: "none", border: "none", cursor: "pointer", color: c.fg, fontSize: 16, padding: 0 }}
      >
        ✕
      </button>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   TELEPHONE CALLER BUTTON
═══════════════════════════════════════════════════════════ */
interface CallBtnProps {
  mobile: string;
  label?: string;
}

export function CallBtn({ mobile, label }: CallBtnProps) {
  return (
    <a
      href={`tel:+91${mobile}`}
      style={{
        background: `linear-gradient(135deg, ${GREEN}, #059669)`,
        color: "#fff",
        borderRadius: 8,
        padding: "5px 12px",
        fontSize: 11,
        fontWeight: 700,
        textDecoration: "none",
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        boxShadow: `0 4px 12px rgba(16, 185, 129, 0.3)`,
        whiteSpace: "nowrap",
      }}
    >
      📞 {label || mobile}
    </a>
  );
}

/* ═══════════════════════════════════════════════════════════
   DATE SEGMENTED PILLS
═══════════════════════════════════════════════════════════ */
interface DatePillProps {
  filter: string;
  setFilter: (val: string) => void;
  from?: string;
  to?: string;
  setFrom: (val: string) => void;
  setTo: (val: string) => void;
}

export function DatePill({ filter, setFilter, from, to, setFrom, setTo }: DatePillProps) {
  const opts = ["Today", "Yesterday", "This Week", "This Month", "Custom", "All Time"];
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
      {opts.map((o) => (
        <button
          key={o}
          onClick={() => setFilter(o)}
          style={{
            background: filter === o ? GOLD : "#FFFFFF",
            border: `1.5px solid ${filter === o ? GOLD : "#E2E8F0"}`,
            color: filter === o ? "#FFFFFF" : GRAY,
            borderRadius: 8,
            padding: "6px 12px",
            fontSize: 11,
            cursor: "pointer",
            fontWeight: 700,
            transition: "all 0.1s",
          }}
        >
          {o}
        </button>
      ))}
      {filter === "Custom" && (
        <div style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
          <input
            type="date"
            value={from || ""}
            onChange={(e) => setFrom(e.target.value)}
            style={{
              border: "1px solid #D1D5DB",
              borderRadius: 8,
              padding: "5px 10px",
              fontSize: 12,
              background: "#FFFFFF",
              color: BLACK,
            }}
          />
          <span style={{ color: GRAY }}>→</span>
          <input
            type="date"
            value={to || ""}
            onChange={(e) => setTo(e.target.value)}
            style={{
              border: "1px solid #D1D5DB",
              borderRadius: 8,
              padding: "5px 10px",
              fontSize: 12,
              background: "#FFFFFF",
              color: BLACK,
            }}
          />
        </div>
      )}
    </div>
  );
}
