import { Sale } from "./types";

export function fmt(n: number): string {
  if (n >= 10000000) {
    return "₹" + (n / 10000000).toFixed(1) + "Cr";
  } else if (n >= 100000) {
    return "₹" + (n / 100000).toFixed(1) + "L";
  } else if (n >= 1000) {
    return "₹" + (n / 1000).toFixed(0) + "K";
  }
  return "₹" + n;
}

export function fmtF(n: number): string {
  return "₹" + Math.round(n).toLocaleString("en-IN");
}

export function pct(a: number, t: number): string {
  return t ? ((a / t) * 100).toFixed(1) : "0.0";
}

export function getRelativeDates() {
  const d = new Date();
  const format = (dt: Date) => {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const r = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${r}`;
  };
  const TODAY = format(d);

  const yesterdayDt = new Date();
  yesterdayDt.setDate(yesterdayDt.getDate() - 1);
  const YESTERDAY = format(yesterdayDt);

  const weekDt = new Date();
  weekDt.setDate(weekDt.getDate() - weekDt.getDay());
  const WEEK_START = format(weekDt);

  const monthDt = new Date(d.getFullYear(), d.getMonth(), 1);
  const MONTH_START = format(monthDt);

  return { TODAY, YESTERDAY, WEEK_START, MONTH_START };
}

export function applyDateFilter(
  sales: Sale[],
  filter: string,
  from?: string,
  to?: string
): Sale[] {
  const { TODAY, YESTERDAY, WEEK_START, MONTH_START } = getRelativeDates();
  return sales.filter((s) => {
    if (filter === "Today") return s.date === TODAY;
    if (filter === "Yesterday") return s.date === YESTERDAY;
    if (filter === "This Week") return s.date >= WEEK_START;
    if (filter === "This Month") return s.date >= MONTH_START;
    if (filter === "Custom" && from && to) {
      return s.date >= from && s.date <= to;
    }
    return true; // All Time
  });
}


// A resilient in-memory fallback in case localStorage is blocked/unavailable in some browser sandbox environments
const memoryStorage: Record<string, string> = {};

export const safeStorage = {
  getItem(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn("Storage getItem warning:", e);
      return memoryStorage[key] || null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn("Storage setItem warning:", e);
      memoryStorage[key] = value;
    }
  },
  removeItem(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn("Storage removeItem warning:", e);
      delete memoryStorage[key];
    }
  }
};

export function doDownloadCSV(rows: any[], filename: string) {
  if (!rows || rows.length === 0) {
    try {
      alert("No data to export.");
    } catch (e) {
      console.warn("No data to export.");
    }
    return;
  }
  const keys = Object.keys(rows[0]);
  const header = keys.join(",");
  const body = rows
    .map((r) =>
      keys
        .map((k) => {
          const val = r[k] == null ? "" : String(r[k]);
          return '"' + val.replace(/"/g, '""') + '"';
        })
        .join(",")
    )
    .join("\n");
  const csv = header + "\n" + body;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 500);
}

export function doPrint(title: string, tableHTML: string) {
  let w: Window | null = null;
  try {
    w = window.open("", "_blank", "width=900,height=700");
  } catch (e) {
    console.error("Popup blocked or sandbox limit:", e);
  }
  if (!w) {
    try {
      alert("Popup blocked. Please allow popups or open the app in a new tab to print reports.");
    } catch (e) {
      console.warn("Popup blocked. Alert blocked too.");
    }
    return;
  }
  try {
    w.document.write(`<!DOCTYPE html><html><head><title>${title}</title>
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:Arial,sans-serif;font-size:12px;color:#111;padding:24px}
      h1{color:#C9A227;font-size:20px;margin-bottom:4px}
      .sub{color:#6B7280;font-size:11px;margin-bottom:16px}
      table{width:100%;border-collapse:collapse;margin-top:12px}
      th{background:#C9A227;color:#fff;padding:9px 11px;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.5px}
      td{padding:8px 11px;border-bottom:1px solid #f0f0f0;font-size:11px}
      tr:nth-child(even) td{background:#fdf8ec}
      tfoot td{background:#f9f9f9;font-weight:700;border-top:2px solid #C9A227}
      .g{color:#10b981;font-weight:700}.r{color:#ef4444;font-weight:700}.y{color:#C9A227;font-weight:700}
      @media print{body{padding:10px}}
    </style></head><body>
    <h1>🛒 Namma Cart — ${title}</h1>
    <div class="sub">Generated: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</div>
    ${tableHTML}
    <script>window.onload=function(){window.print()}<\/script>
    </body></html>`);
    w.document.close();
  } catch (e) {
    console.error("Failed to write print document:", e);
  }
}

