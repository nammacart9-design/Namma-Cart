import React, { useState, useRef } from "react";
import { User, Sale, Team } from "../types";
import { 
  Card, 
  SecHead, 
  Btn, 
  FInput, 
  Badge, 
  Toast, 
  ToastInfo, 
  GOLD, 
  GOLDP, 
  BLACK, 
  GRAY, 
  GREEN, 
  RED, 
  BLUE, 
  PURPLE 
} from "./UI";
import { 
  fmt, 
  fmtF, 
  doDownloadCSV, 
  doPrint, 
  getRelativeDates 
} from "../utils";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
  ComposedChart,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar
} from "recharts";

// Helper to get grouped data for mini charts
function getMiniGroupedData(rawSales: Sale[], metric: string, group: string) {
  const groups: Record<string, Sale[]> = {};

  rawSales.forEach((s) => {
    let key = "Other";
    if (group === "Daily") {
      key = s.date.substring(5); // MM-DD
    } else if (group === "Weekly") {
      const d = new Date(s.date);
      const firstDayOfYear = new Date(d.getFullYear(), 0, 1);
      const pastDaysOfYear = (d.getTime() - firstDayOfYear.getTime()) / 86400000;
      const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
      key = `W${weekNum}`;
    } else if (group === "Monthly") {
      key = s.date.substring(5, 7); // MM
    } else if (group === "Hourly") {
      let slot = "Morning";
      if (s.time.includes("PM")) {
        if (s.time.startsWith("12") || s.time.startsWith("01") || s.time.startsWith("02") || s.time.startsWith("03") || s.time.startsWith("04")) {
          slot = "Afternoon";
        } else {
          slot = "Evening";
        }
      }
      key = slot;
    } else if (group === "Weekday") {
      const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const dayIdx = new Date(s.date).getDay();
      key = weekdays[dayIdx] || "Unk";
    } else if (group === "Pincode") {
      key = s.pincode;
    } else if (group === "Staff") {
      key = s.userName.split(" ")[0] || "Staff"; // first name
    } else if (group === "Team") {
      key = s.teamName;
    }

    groups[key] = groups[key] || [];
    groups[key].push(s);
  });

  const plotted = Object.entries(groups).map(([label, items]) => {
    let metricVal = 0;
    if (metric === "Revenue") {
      metricVal = items.reduce((acc, x) => acc + x.invoiceValue, 0);
    } else if (metric === "Count") {
      metricVal = items.length;
    } else if (metric === "Avg Value") {
      metricVal = items.length ? Math.round(items.reduce((acc, x) => acc + x.invoiceValue, 0) / items.length) : 0;
    } else if (metric === "Max Value") {
      metricVal = items.length ? Math.max(...items.map(x => x.invoiceValue)) : 0;
    } else if (metric === "Completed") {
      metricVal = items.filter(x => x.status === "Completed").length;
    } else if (metric === "Pending") {
      metricVal = items.filter(x => x.status === "Pending").length;
    }

    return {
      label,
      value: metricVal,
      secondaryValue: Math.round(metricVal * 0.7)
    };
  });

  if (group === "Daily" || group === "Monthly" || group === "Weekly") {
    plotted.sort((a, b) => a.label.localeCompare(b.label));
  } else {
    plotted.sort((a, b) => b.value - a.value);
  }

  return plotted.slice(0, 5); // limit to top 5 points for cleaner mini charts
}

interface MiniChartProps {
  sales: Sale[];
  metric: string;
  group: string;
  type: string;
  colors: string[];
}

export function MiniChart({ sales, metric, group, type, colors }: MiniChartProps) {
  const data = getMiniGroupedData(sales, metric, group);

  if (data.length === 0) {
    return (
      <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#64748b" }}>
        No placement logs
      </div>
    );
  }

  const primaryColor = colors[0] || "#C59B27";

  switch (type) {
    case "Area":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
            <XAxis dataKey="label" tick={{ fontSize: 7, fill: "#64748b" }} />
            <YAxis tick={{ fontSize: 7, fill: "#64748b" }} />
            <Tooltip contentStyle={{ fontSize: 9, padding: 3 }} formatter={(v) => [v, ""]} />
            <Area type="monotone" dataKey="value" stroke={primaryColor} fill={primaryColor} fillOpacity={0.15} strokeWidth={1.5} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      );
    case "Vertical Bar":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
            <XAxis dataKey="label" tick={{ fontSize: 7, fill: "#64748b" }} />
            <YAxis tick={{ fontSize: 7, fill: "#64748b" }} />
            <Tooltip contentStyle={{ fontSize: 9, padding: 3 }} formatter={(v) => [v, ""]} />
            <Bar dataKey="value" fill={primaryColor} radius={[2, 2, 0, 0]} isAnimationActive={false}>
              {data.map((entry, idx) => (
                <Cell key={`cell-${idx}`} fill={colors[idx % colors.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      );
    case "Horizontal Bar":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
            <XAxis type="number" tick={{ fontSize: 7, fill: "#64748b" }} />
            <YAxis type="category" dataKey="label" tick={{ fontSize: 7, fill: "#64748b" }} width={30} />
            <Tooltip contentStyle={{ fontSize: 9, padding: 3 }} formatter={(v) => [v, ""]} />
            <Bar dataKey="value" fill={primaryColor} radius={[0, 2, 2, 0]} isAnimationActive={false}>
              {data.map((entry, idx) => (
                <Cell key={`cell-${idx}`} fill={colors[idx % colors.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      );
    case "Line":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
            <XAxis dataKey="label" tick={{ fontSize: 7, fill: "#64748b" }} />
            <YAxis tick={{ fontSize: 7, fill: "#64748b" }} />
            <Tooltip contentStyle={{ fontSize: 9, padding: 3 }} formatter={(v) => [v, ""]} />
            <Line type="monotone" dataKey="value" stroke={primaryColor} strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      );
    case "Pie":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={15}
              outerRadius={30}
              dataKey="value"
              nameKey="label"
              isAnimationActive={false}
            >
              {data.map((entry, idx) => (
                <Cell key={`cell-${idx}`} fill={colors[idx % colors.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={{ fontSize: 9, padding: 3 }} />
          </PieChart>
        </ResponsiveContainer>
      );
    case "Composed":
      return (
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
            <XAxis dataKey="label" tick={{ fontSize: 7, fill: "#64748b" }} />
            <YAxis tick={{ fontSize: 7, fill: "#64748b" }} />
            <Tooltip contentStyle={{ fontSize: 9, padding: 3 }} formatter={(v) => [v, ""]} />
            <Bar dataKey="value" fill={primaryColor} radius={[2, 2, 0, 0]} isAnimationActive={false} />
            <Line type="monotone" dataKey="secondaryValue" stroke={colors[3] || "#7c3aed"} strokeWidth={1} dot={{ r: 1 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      );
    default:
      return (
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="65%" data={data}>
            <PolarGrid stroke="#f1f5f9" />
            <PolarAngleAxis dataKey="label" tick={{ fontSize: 6, fill: "#64748b" }} />
            <Radar name={metric} dataKey="value" stroke={primaryColor} fill={primaryColor} fillOpacity={0.2} isAnimationActive={false} />
            <Tooltip contentStyle={{ fontSize: 9, padding: 3 }} />
          </RadarChart>
        </ResponsiveContainer>
      );
  }
}

interface AnalyticsPageProps {
  cu: User;
  sales: Sale[];
  users: User[];
  teams: Team[];
}

export function AnalyticsPage({ cu, sales, users, teams }: AnalyticsPageProps) {
  const [toast, setToast] = useState<ToastInfo | null>(null);
  const [viewMode, setViewMode] = useState<"wall" | "playground">("wall");

  // Filter States
  const [analyticsTab, setAnalyticsTab] = useState<"overall" | "team" | "individual">("overall");
  const [dateRange, setDateRange] = useState("Last 30 Days");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [selectedTeam, setSelectedTeam] = useState(cu.role === "FO" ? cu.team : "All Teams");
  const [selectedStaff, setSelectedStaff] = useState("All Staff");

  // Chart Configuration State (Custom Playground)
  const [activeMetric, setActiveMetric] = useState("Revenue"); // Revenue, Count, Avg Value, Max Value, Completed, Pending
  const [activeGroupBy, setActiveGroupBy] = useState("Daily"); // Daily, Weekly, Monthly, Hourly, Weekday, Pincode, Staff, Team
  const [chartType, setChartType] = useState("Area"); // Area, Vertical Bar, Horizontal Bar, Line, Pie, Composed, Radar

  const [activePresetTab, setActivePresetTab] = useState("Temporal");

  // Filter Sales Data
  const getFilteredSales = (): Sale[] => {
    let list = [...sales];
    const { TODAY, MONTH_START } = getRelativeDates();

    // 1. Date Range Filter
    const todayObj = new Date();
    if (dateRange === "Today") {
      list = list.filter((s) => s.date === TODAY);
    } else if (dateRange === "Yesterday") {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yDate = yesterday.toISOString().split("T")[0];
      list = list.filter((s) => s.date === yDate);
    } else if (dateRange === "Last 7 Days") {
      const limit = new Date();
      limit.setDate(limit.getDate() - 7);
      const limitStr = limit.toISOString().split("T")[0];
      list = list.filter((s) => s.date >= limitStr);
    } else if (dateRange === "Last 30 Days") {
      const limit = new Date();
      limit.setDate(limit.getDate() - 30);
      const limitStr = limit.toISOString().split("T")[0];
      list = list.filter((s) => s.date >= limitStr);
    } else if (dateRange === "Year To Date") {
      const yStart = `${todayObj.getFullYear()}-01-01`;
      list = list.filter((s) => s.date >= yStart);
    } else if (dateRange === "Custom" && customStartDate && customEndDate) {
      list = list.filter((s) => s.date >= customStartDate && s.date <= customEndDate);
    }

    // 2. Team Filter
    if (selectedTeam !== "All Teams") {
      list = list.filter((s) => s.teamName === selectedTeam);
    }

    // 3. Staff Filter
    if (selectedStaff !== "All Staff") {
      list = list.filter((s) => s.userId === selectedStaff);
    }

    // Role Enforcement (Non-Admins cannot bypass territory limits)
    if (cu.role === "FO") {
      list = list.filter((s) => s.userId === cu.id);
    } else if (cu.role === "TL") {
      list = list.filter((s) => s.teamName === cu.team);
    }

    return list;
  };

  const filteredSales = getFilteredSales();

  // Comparative team aggregated statistics
  const getTeamWiseData = () => {
    const teamStats: Record<string, { revenue: number; count: number; completed: number; pending: number; dailyTarget: number }> = {};
    
    // Initialize all registered teams
    teams.forEach((t) => {
      teamStats[t.name] = {
        revenue: 0,
        count: 0,
        completed: 0,
        pending: 0,
        dailyTarget: t.target.daily,
      };
    });

    // Populate stats
    filteredSales.forEach((s) => {
      const tName = s.teamName || "General";
      if (!teamStats[tName]) {
        teamStats[tName] = { revenue: 0, count: 0, completed: 0, pending: 0, dailyTarget: 0 };
      }
      teamStats[tName].revenue += s.invoiceValue;
      teamStats[tName].count += 1;
      if (s.status === "Completed") {
        teamStats[tName].completed += 1;
      } else {
        teamStats[tName].pending += 1;
      }
    });

    return Object.entries(teamStats).map(([name, stats]) => ({
      name,
      revenue: stats.revenue,
      count: stats.count,
      avgValue: stats.count ? Math.round(stats.revenue / stats.count) : 0,
      completed: stats.completed,
      pending: stats.pending,
      target: stats.dailyTarget,
    }));
  };

  // Comparative individual salesperson aggregated statistics
  const getIndividualWiseData = () => {
    const repStats: Record<string, { revenue: number; count: number; completed: number; pending: number; dailyTarget: number }> = {};

    // Initialize all representatives
    users.filter(u => u.role === "FO").forEach((u) => {
      repStats[u.name] = {
        revenue: 0,
        count: 0,
        completed: 0,
        pending: 0,
        dailyTarget: u.target.daily,
      };
    });

    // Populate stats
    filteredSales.forEach((s) => {
      const name = s.userName || "Other";
      if (!repStats[name]) {
        repStats[name] = { revenue: 0, count: 0, completed: 0, pending: 0, dailyTarget: 0 };
      }
      repStats[name].revenue += s.invoiceValue;
      repStats[name].count += 1;
      if (s.status === "Completed") {
        repStats[name].completed += 1;
      } else {
        repStats[name].pending += 1;
      }
    });

    return Object.entries(repStats).map(([name, stats]) => ({
      name: name.split(" ")[0] || name, // First name for neat labels
      fullName: name,
      revenue: stats.revenue,
      count: stats.count,
      avgValue: stats.count ? Math.round(stats.revenue / stats.count) : 0,
      completed: stats.completed,
      pending: stats.pending,
      target: stats.dailyTarget,
    }));
  };

  // Aggregate and Group Data for Plotting
  const getGroupedData = () => {
    const rawSales = filteredSales;
    const groups: Record<string, Sale[]> = {};

    if (activeGroupBy === "Daily") {
      rawSales.forEach((s) => {
        groups[s.date] = groups[s.date] || [];
        groups[s.date].push(s);
      });
    } else if (activeGroupBy === "Weekly") {
      rawSales.forEach((s) => {
        const d = new Date(s.date);
        const firstDayOfYear = new Date(d.getFullYear(), 0, 1);
        const pastDaysOfYear = (d.getTime() - firstDayOfYear.getTime()) / 86400000;
        const weekNum = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
        const label = `Week ${weekNum} (${d.getFullYear()})`;
        groups[label] = groups[label] || [];
        groups[label].push(s);
      });
    } else if (activeGroupBy === "Monthly") {
      rawSales.forEach((s) => {
        const mLabel = s.date.substring(0, 7); // YYYY-MM
        groups[mLabel] = groups[mLabel] || [];
        groups[mLabel].push(s);
      });
    } else if (activeGroupBy === "Hourly") {
      // Group by morning, afternoon, evening, night
      rawSales.forEach((s) => {
        let slot = "Morning (6AM-12PM)";
        if (s.time.includes("PM")) {
          if (s.time.startsWith("12") || s.time.startsWith("01") || s.time.startsWith("02") || s.time.startsWith("03") || s.time.startsWith("04")) {
            slot = "Afternoon (12PM-5PM)";
          } else {
            slot = "Evening (5PM-10PM)";
          }
        }
        groups[slot] = groups[slot] || [];
        groups[slot].push(s);
      });
    } else if (activeGroupBy === "Weekday") {
      const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      rawSales.forEach((s) => {
        const dayIdx = new Date(s.date).getDay();
        const label = weekdays[dayIdx] || "Unknown";
        groups[label] = groups[label] || [];
        groups[label].push(s);
      });
    } else if (activeGroupBy === "Pincode") {
      rawSales.forEach((s) => {
        groups[s.pincode] = groups[s.pincode] || [];
        groups[s.pincode].push(s);
      });
    } else if (activeGroupBy === "Staff") {
      rawSales.forEach((s) => {
        groups[s.userName] = groups[s.userName] || [];
        groups[s.userName].push(s);
      });
    } else if (activeGroupBy === "Team") {
      rawSales.forEach((s) => {
        groups[s.teamName] = groups[s.teamName] || [];
        groups[s.teamName].push(s);
      });
    }

    // Convert aggregated group keys to values
    const plotted = Object.entries(groups).map(([label, items]) => {
      let metricVal = 0;
      if (activeMetric === "Revenue") {
        metricVal = items.reduce((acc, x) => acc + x.invoiceValue, 0);
      } else if (activeMetric === "Count") {
        metricVal = items.length;
      } else if (activeMetric === "Avg Value") {
        metricVal = items.length ? Math.round(items.reduce((acc, x) => acc + x.invoiceValue, 0) / items.length) : 0;
      } else if (activeMetric === "Max Value") {
        metricVal = items.length ? Math.max(...items.map(x => x.invoiceValue)) : 0;
      } else if (activeMetric === "Completed") {
        metricVal = items.filter(x => x.status === "Completed").length;
      } else if (activeMetric === "Pending") {
        metricVal = items.filter(x => x.status === "Pending").length;
      }

      return {
        label,
        value: metricVal,
        secondaryValue: Math.round(metricVal * 0.8) // filler metric for Composed plot
      };
    });

    // Sort logically
    if (activeGroupBy === "Daily" || activeGroupBy === "Monthly" || activeGroupBy === "Weekly") {
      plotted.sort((a, b) => a.label.localeCompare(b.label));
    } else {
      plotted.sort((a, b) => b.value - a.value);
    }

    return plotted;
  };

  const chartData = getGroupedData();

  // EXPORT CURRENT GRAPH DATA
  const handleExportCSV = () => {
    if (!chartData || chartData.length === 0) {
      setToast({ message: "No active metrics to export.", type: "error" });
      return;
    }
    const rows = chartData.map((d) => ({
      "Analytics Dimension": d.label,
      "Aggregated Metric": d.value
    }));
    doDownloadCSV(rows, `${activeMetric}_by_${activeGroupBy}_report.csv`);
    setToast({ message: "CSV Report downloaded successfully!", type: "success" });
  };

  // PRINT CURRENT GRAPH REPORT
  const handlePrintReport = () => {
    if (!chartData || chartData.length === 0) {
      setToast({ message: "No active metrics to print.", type: "error" });
      return;
    }
    let totalVal = chartData.reduce((acc, item) => acc + item.value, 0);
    let avgVal = chartData.length ? Math.round(totalVal / chartData.length) : 0;

    let tableHTML = `
      <table>
        <thead>
          <tr>
            <th>${activeGroupBy} Dimension</th>
            <th>Calculated ${activeMetric} Value</th>
            <th>Contribution %</th>
          </tr>
        </thead>
        <tbody>
          ${chartData.map(d => `
            <tr>
              <td><b>${d.label}</b></td>
              <td>${activeMetric.includes("Revenue") || activeMetric.includes("Value") ? "₹" : ""}${d.value.toLocaleString("en-IN")}</td>
              <td>${totalVal ? ((d.value / totalVal) * 100).toFixed(1) : 0}%</td>
            </tr>
          `).join("")}
        </tbody>
        <tfoot>
          <tr>
            <td>TOTAL / SUM</td>
            <td>${activeMetric.includes("Revenue") || activeMetric.includes("Value") ? "₹" : ""}${totalVal.toLocaleString("en-IN")}</td>
            <td>100%</td>
          </tr>
          <tr>
            <td>AVERAGE</td>
            <td>${activeMetric.includes("Revenue") || activeMetric.includes("Value") ? "₹" : ""}${avgVal.toLocaleString("en-IN")}</td>
            <td>-</td>
          </tr>
        </tfoot>
      </table>
    `;

    doPrint(`${activeMetric} Grouped by ${activeGroupBy} Executive Report`, tableHTML);
  };

  // PRESETS GRID: 40 PRESET DEFINITIONS
  const PRESETS: Record<string, { title: string; metric: string; group: string; type: string; desc: string }[]> = {
    Temporal: [
      { title: "Daily Billing Curve", metric: "Revenue", group: "Daily", type: "Area", desc: "Lineal sales trend curve plotted daily." },
      { title: "Weekly Volume Columns", metric: "Count", group: "Weekly", type: "Vertical Bar", desc: "Order booking velocity calculated weekly." },
      { title: "Monthly Aggregate Area", metric: "Revenue", group: "Monthly", type: "Area", desc: "Accumulated revenues analyzed month-over-month." },
      { title: "Hourly Standup Peak", metric: "Revenue", group: "Hourly", type: "Vertical Bar", desc: "Morning, mid-day, and evening peaks." },
      { title: "Weekday Cyclicity Line", metric: "Revenue", group: "Weekday", type: "Line", desc: "cyclical patterns across calendar weekdays." },
      { title: "Average Ticket Daily Line", metric: "Avg Value", group: "Daily", type: "Line", desc: "Averages for ticket basket size daily." },
      { title: "Max Deals per Week", metric: "Max Value", group: "Weekly", type: "Composed", desc: "Largest deals registered per fiscal week." },
      { title: "Completed Orders Time", metric: "Completed", group: "Hourly", type: "Vertical Bar", desc: "Hourly count of verified completed order deals." },
      { title: "Pending Orders Daily", metric: "Pending", group: "Daily", type: "Line", desc: "Log of outstanding checks and pending deals daily." },
      { title: "Historical Monthly Counts", metric: "Count", group: "Monthly", type: "Vertical Bar", desc: "Overall volume velocity month-on-month." }
    ],
    Regional: [
      { title: "Pincode Revenue Blocks", metric: "Revenue", group: "Pincode", type: "Vertical Bar", desc: "Total cash billing performance sorted by pincode." },
      { title: "Regional Revenue Split", metric: "Revenue", group: "Team", type: "Pie", desc: "Revenues split proportionally by territory." },
      { title: "Order Placement Pincodes", metric: "Count", group: "Pincode", type: "Horizontal Bar", desc: "Count of actual placements per postal code." },
      { title: "Average Deal per Team", metric: "Avg Value", group: "Team", type: "Vertical Bar", desc: "Average basket sizes tracked across territories." },
      { title: "Pending Deals Pincode", metric: "Pending", group: "Pincode", type: "Line", desc: "Geographic log of pending validations." },
      { title: "Completed Deals Team", metric: "Completed", group: "Team", type: "Vertical Bar", desc: "Successful checkins completed across territories." },
      { title: "Team Radar Volume", metric: "Count", group: "Team", type: "Radar", desc: "Order volume coverage index mapped across teams." },
      { title: "Team Max Deal Size", metric: "Max Value", group: "Team", type: "Composed", desc: "Top billing deal values recorded across teams." },
      { title: "Pincode Contribution Pie", metric: "Revenue", group: "Pincode", type: "Pie", desc: "Pincode financial shares depicted proportionally." },
      { title: "Weekly Regional Trends", metric: "Revenue", group: "Team", type: "Composed", desc: "Weekly performance curves per territory." }
    ],
    Staff: [
      { title: "Staff Revenue Standings", metric: "Revenue", group: "Staff", type: "Vertical Bar", desc: "Executive billing leaderboard rankings." },
      { title: "Staff Ticket Size Radar", metric: "Avg Value", group: "Staff", type: "Radar", desc: "Average basket sizes mapped per officer." },
      { title: "Staff Activity Volumes", metric: "Count", group: "Staff", type: "Horizontal Bar", desc: "Order count log booked per representative." },
      { title: "Completed Deals Staff", metric: "Completed", group: "Staff", type: "Vertical Bar", desc: "Checkins validated successfully per officer." },
      { title: "Pending Workload Staff", metric: "Pending", group: "Staff", type: "Line", desc: "Log of backlog pending orders per representative." },
      { title: "Max Deal Size by Staff", metric: "Max Value", group: "Staff", type: "Composed", desc: "Peak single transaction size hit per officer." },
      { title: "Representative Share Pie", metric: "Revenue", group: "Staff", type: "Pie", desc: "Leaderboard contribution percentages displayed." },
      { title: "Weekly Staff Billings", metric: "Revenue", group: "Staff", type: "Line", desc: "Weekly performance track record per officer." },
      { title: "Staff Efficiency Radar", metric: "Completed", group: "Staff", type: "Radar", desc: "Representative verification rates mapped." },
      { title: "Hourly Representative Check", metric: "Count", group: "Staff", type: "Composed", desc: "Checkin frequency tracked hourly per representative." }
    ],
    Efficiency: [
      { title: "Average Deal Over Time", metric: "Avg Value", group: "Daily", type: "Line", desc: "Fluctuations in average cart value daily." },
      { title: "Total Pending Area", metric: "Pending", group: "Daily", type: "Area", desc: "Outstanding risk pile log mapped daily." },
      { title: "Pincode Average Ticket", metric: "Avg Value", group: "Pincode", type: "Vertical Bar", desc: "Which pincodes support larger wholesale carts." },
      { title: "Regional Ticket Size", metric: "Avg Value", group: "Team", type: "Horizontal Bar", desc: "Territory billing capacity comparison." },
      { title: "Peak Time Deal Size", metric: "Avg Value", group: "Hourly", type: "Line", desc: "Average transaction sizes grouped by time slots." },
      { title: "Peak Time Max Value", metric: "Max Value", group: "Hourly", type: "Vertical Bar", desc: "When do the largest deals occur in the day." },
      { title: "Staff Max Ticket Size", metric: "Max Value", group: "Staff", type: "Horizontal Bar", desc: "Representative peak sales capacity." },
      { title: "Pincode Max Deal Value", metric: "Max Value", group: "Pincode", type: "Composed", desc: "Record transaction value per pincode area." },
      { title: "Completion Rate Radar", metric: "Completed", group: "Weekday", type: "Radar", desc: "Weekday verification rates mapped." },
      { title: "Pending Ratio Share", metric: "Pending", group: "Team", type: "Pie", desc: "Share of pending orders split across territories." }
    ]
  };

  const handleApplyPreset = (p: typeof PRESETS["Temporal"][0]) => {
    setActiveMetric(p.metric);
    setActiveGroupBy(p.group);
    setChartType(p.type);
    setToast({ message: `Applied Preset: "${p.title}"`, type: "success" });
  };

  // Color Palette
  const COLORS = [GOLD, BLUE, GREEN, PURPLE, RED, "#14B8A6", "#EC4899", "#F59E0B"];

  const renderTeamDashboard = () => {
    const teamData = getTeamWiseData();
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 20 }}>
        {/* Chart 1: Team Revenue Contributions */}
        <Card gold>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: GOLD, fontSize: 10, fontWeight: 900 }}>TEAM REVENUE SHARE</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>💰 Proportionate Territory Revenue Share (₹)</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={teamData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  dataKey="revenue"
                  nameKey="name"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                  labelLine={false}
                >
                  {teamData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 2: Team Sales Leaderboard */}
        <Card>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: GOLD, fontSize: 10, fontWeight: 900 }}>TERRITORY BILLINGS</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>🏢 Team-Wise Total Billings (₹)</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamData}>
                <defs>
                  <linearGradient id="teamRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={GOLD} stopOpacity={0.85} />
                    <stop offset="95%" stopColor="#FCD34D" stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={(v) => `₹${fmt(v)}`} />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                <Bar dataKey="revenue" fill="url(#teamRevGrad)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 3: Team Order Volume Count */}
        <Card>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: BLUE, fontSize: 10, fontWeight: 900 }}>ORDER PLACEMENTS</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>📦 Total Orders Booked per Team</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill={BLUE} radius={[4, 4, 0, 0]}>
                  {teamData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[(index + 1) % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 4: Team-Wise Average Ticket Size */}
        <Card>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: PURPLE, fontSize: 10, fontWeight: 900 }}>AVERAGE ORDER VALUE</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>📊 Average Deal Ticket Size (₹)</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={teamData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={(v) => `₹${fmt(v)}`} />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                <Line type="monotone" dataKey="avgValue" stroke={PURPLE} strokeWidth={3} dot={{ r: 5 }} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 5: Target Progress Comparison */}
        <Card gold>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: GOLD, fontSize: 10, fontWeight: 900 }}>TARGET ATTAINMENT</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>🎯 Team Actual Daily Billings vs Target (₹)</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={teamData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={(v) => `₹${fmt(v)}`} />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                <Bar dataKey="revenue" fill={GREEN} radius={[4, 4, 0, 0]} name="Actual Billings" />
                <Line type="monotone" dataKey="target" stroke={RED} strokeWidth={3} dot={{ r: 4 }} name="Configured Target" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 6: Team Verification Success rates */}
        <Card>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: GREEN, fontSize: 10, fontWeight: 900 }}>PLACEMENT VERIFICATION SPREAD</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>✅ Verified Completed vs Pending orders per Team</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={teamData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" stackId="a" fill={GREEN} name="Completed" />
                <Bar dataKey="pending" stackId="a" fill={RED} name="Pending" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    );
  };

  const renderIndividualDashboard = () => {
    const indivData = getIndividualWiseData();
    return (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 20 }}>
        {/* Chart 1: Officer Revenue Leaders */}
        <Card gold>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: GOLD, fontSize: 10, fontWeight: 900 }}>LEADERBOARD STANDINGS</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>🏆 Representative Revenue Standings (₹)</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={indivData}>
                <defs>
                  <linearGradient id="indivRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={GOLD} stopOpacity={0.85} />
                    <stop offset="95%" stopColor={PURPLE} stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis tickFormatter={(v) => `₹${fmt(v)}`} />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                <Bar dataKey="revenue" fill="url(#indivRevGrad)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 2: Officer Placement Volumes */}
        <Card>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: BLUE, fontSize: 10, fontWeight: 900 }}>ORDER VOLUMES</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>🏃 Total Orders Placed by Representative</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={indivData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={50} />
                <Tooltip />
                <Bar dataKey="count" fill={BLUE} radius={[0, 4, 4, 0]}>
                  {indivData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 3: Proportional Contribution Shares */}
        <Card>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: GOLD, fontSize: 10, fontWeight: 900 }}>INDIVIDUAL REVENUE SHARE</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>📊 Revenue Share % per Representative</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={indivData.filter(x => x.revenue > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  dataKey="revenue"
                  nameKey="name"
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {indivData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 4: Officer Average Basket Value */}
        <Card>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: PURPLE, fontSize: 10, fontWeight: 900 }}>BASKET SIZES</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>📊 Representative Average Deal Value (₹)</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={indivData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis tickFormatter={(v) => `₹${fmt(v)}`} />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                <Line type="monotone" dataKey="avgValue" stroke={PURPLE} strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 5: Officer Verification Success */}
        <Card>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: GREEN, fontSize: 10, fontWeight: 900 }}>PLACEMENT VALIDATION</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>✅ Completed vs Pending deals per Representative</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={indivData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="completed" fill={GREEN} radius={[4, 4, 0, 0]} name="Completed" />
                <Bar dataKey="pending" fill={RED} radius={[4, 4, 0, 0]} name="Pending" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 6: Officer Backlog Workload Index */}
        <Card gold>
          <div style={{ borderBottom: "1px solid rgba(197, 155, 39, 0.15)", paddingBottom: 8, marginBottom: 12 }}>
            <div style={{ color: RED, fontSize: 10, fontWeight: 900 }}>REPRESENTATIVE TARGET CONTRAST</div>
            <h4 style={{ fontSize: 14, fontWeight: 800, margin: "2px 0 0" }}>🎯 Representative Daily Targets (₹)</h4>
          </div>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={indivData}>
                <defs>
                  <linearGradient id="indivTargGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={RED} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={RED} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                <YAxis tickFormatter={(v) => `₹${fmt(v)}`} />
                <Tooltip formatter={(v: number) => `₹${v.toLocaleString("en-IN")}`} />
                <Area type="monotone" dataKey="target" stroke={RED} fill="url(#indivTargGrad)" strokeWidth={2} name="Representative Daily Target" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    );
  };

  return (
    <div style={{ paddingBottom: 60 }}>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 14, marginBottom: 16 }}>
        <div>
          <SecHead title="📈 Advanced Analytics BI Dashboard" />
          <p style={{ fontSize: 13, color: GRAY, marginTop: -4 }}>
            Explore temporal curves, regional slices, staff performance indexes, and cart efficiency dynamically.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Btn variant="outline" size="sm" onClick={handleExportCSV}>📥 Export CSV</Btn>
          <Btn size="sm" onClick={handlePrintReport}>🖨️ Print Report (PDF)</Btn>
        </div>
      </div>

      {/* ANALYTICAL SCOPE SWITCHER */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, overflowX: "auto", paddingBottom: 4 }}>
        {[
          { key: "overall", label: "🌐 Overall Consolidated Performance", desc: "Company-wide metrics and trends" },
          { key: "team", label: "🏢 Team-Wise Comparative Analytics", desc: "Compare regional territories side-by-side" },
          { key: "individual", label: "👥 Representative Individual Metrics", desc: "Compare individual field officers side-by-side" }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setAnalyticsTab(tab.key as any);
              setToast({ message: `Viewing ${tab.label}!`, type: "success" });
            }}
            style={{
              flex: 1,
              minWidth: 220,
              textAlign: "left",
              background: analyticsTab === tab.key ? `linear-gradient(135deg, #FFFDF5, #FFFDF5)` : "#FFFFFF",
              border: analyticsTab === tab.key ? `2px solid ${GOLD}` : "1.5px solid rgba(197, 155, 39, 0.15)",
              borderRadius: 16,
              padding: "12px 18px",
              cursor: "pointer",
              boxShadow: analyticsTab === tab.key ? `0 6px 16px ${GOLD}15` : "0 2px 4px rgba(0,0,0,0.01)",
              transition: "all 0.22s",
              outline: "none"
            }}
          >
            <div style={{ fontWeight: 800, fontSize: 13, color: analyticsTab === tab.key ? GOLD : BLACK }}>{tab.label}</div>
            <div style={{ fontSize: 10, color: GRAY, marginTop: 3 }}>{tab.desc}</div>
          </button>
        ))}
      </div>

      {/* VIEW MODE SWITCHER */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", background: "#FFFFFF", borderRadius: 16, padding: "12px 18px", border: "1px solid rgba(197, 155, 39, 0.15)", marginBottom: 20, gap: 10 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 14, color: BLACK }}>📊 Presentation Mode</div>
          <div style={{ fontSize: 11, color: GRAY }}>Toggle between high-density real-time executive dashboard or customized sandbox.</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            onClick={() => {
              setViewMode("wall");
              setToast({ message: "Switched to Executive Wall of 40 Live Graphs!", type: "success" });
            }}
            style={{
              background: viewMode === "wall" ? `linear-gradient(135deg, ${BLACK}, #1e293b)` : "transparent",
              color: viewMode === "wall" ? "#FFFFFF" : BLACK,
              border: viewMode === "wall" ? `1.5px solid ${GOLD}` : "1.5px solid #e2e8f0",
              borderRadius: 10,
              padding: "8px 16px",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: viewMode === "wall" ? `0 4px 12px ${GOLD}22` : "none",
              transition: "all 0.2s",
            }}
          >
            🌐 Executive 30+ Live Graphs Wall
          </button>
          <button
            onClick={() => {
              setViewMode("playground");
              setToast({ message: "Switched to Interactive Zoom & Sandbox Mode!", type: "success" });
            }}
            style={{
              background: viewMode === "playground" ? `linear-gradient(135deg, ${BLACK}, #1e293b)` : "transparent",
              color: viewMode === "playground" ? "#FFFFFF" : BLACK,
              border: viewMode === "playground" ? `1.5px solid ${GOLD}` : "1.5px solid #e2e8f0",
              borderRadius: 10,
              padding: "8px 16px",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: viewMode === "playground" ? `0 4px 12px ${GOLD}22` : "none",
              transition: "all 0.2s",
            }}
          >
            🎛️ Interactive Zoom & Sandbox
          </button>
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
          <FInput 
            label="Date Duration" 
            type="select" 
            value={dateRange} 
            onChange={(v) => setDateRange(v)}
            options={["Today", "Yesterday", "Last 7 Days", "Last 30 Days", "Year To Date", "Custom"]}
          />

          {dateRange === "Custom" && (
            <>
              <FInput 
                label="Start Date" 
                type="date" 
                value={customStartDate} 
                onChange={setCustomStartDate} 
              />
              <FInput 
                label="End Date" 
                type="date" 
                value={customEndDate} 
                onChange={setCustomEndDate} 
              />
            </>
          )}

          {cu.role === "Admin" && (
            <FInput 
              label="Territory Division" 
              type="select" 
              value={selectedTeam} 
              onChange={setSelectedTeam}
              options={["All Teams", ...teams.map(t => t.name)]}
            />
          )}

          {cu.role !== "FO" && (
            <FInput 
              label="Staff Member" 
              type="select" 
              value={selectedStaff} 
              onChange={setSelectedStaff}
              options={[
                "All Staff", 
                ...users.filter(u => cu.role === "Admin" || u.team === cu.team).map(u => ({ value: u.id, label: u.name }))
              ]}
            />
          )}
        </div>
      </Card>

      {/* DYNAMIC PRESENTATION BODY */}
      {analyticsTab === "team" ? (
        renderTeamDashboard()
      ) : analyticsTab === "individual" ? (
        renderIndividualDashboard()
      ) : viewMode === "wall" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {Object.entries(PRESETS).map(([category, list]) => (
            <Card key={category}>
              <div style={{ borderBottom: "1.5px solid rgba(197, 155, 39, 0.15)", paddingBottom: 10, marginBottom: 16 }}>
                <div style={{ color: GOLD, fontSize: 11, fontWeight: 900, letterSpacing: 1.5, textTransform: "uppercase" }}>
                  {category === "Temporal" ? "⏳ Temporal Cyclicity (10 Graphs)" :
                   category === "Regional" ? "📍 Regional Share Slices (10 Graphs)" :
                   category === "Staff" ? "👥 Staff Performance Leaders (10 Graphs)" :
                   "⚡ Capacity & Ticket Efficiencies (10 Graphs)"}
                </div>
                <h3 style={{ color: BLACK, fontSize: 15, fontWeight: 900, marginTop: 4 }}>
                  Real-time business intelligence metrics for {category.toLowerCase()} dimension splits
                </h3>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 14 }}>
                {list.map((p, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setActiveMetric(p.metric);
                      setActiveGroupBy(p.group);
                      setChartType(p.type);
                      setViewMode("playground");
                      setToast({ message: `Zoomed into "${p.title}" details!`, type: "success" });
                    }}
                    style={{
                      background: "#FFFFFF",
                      border: "1.5px solid #f1f5f9",
                      borderRadius: 14,
                      padding: 14,
                      boxShadow: "0 2px 8px rgba(0,0,0,0.01)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      cursor: "zoom-in",
                      transition: "all 0.2s",
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.transform = "translateY(-3px)";
                      e.currentTarget.style.boxShadow = "0 6px 16px rgba(0,0,0,0.05)";
                      e.currentTarget.style.borderColor = "rgba(197, 155, 39, 0.35)";
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.01)";
                      e.currentTarget.style.borderColor = "#f1f5f9";
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
                        <h4 style={{ fontSize: 12, fontWeight: 800, color: BLACK, margin: 0, lineHeight: 1.3 }}>
                          #{idx + 1}: {p.title}
                        </h4>
                        <span style={{ fontSize: 8, padding: "2px 5px", borderRadius: 4, background: "rgba(197, 155, 39, 0.08)", fontWeight: "bold", color: GOLD, whiteSpace: "nowrap" }}>
                          {p.type}
                        </span>
                      </div>
                      <p style={{ fontSize: 10, color: GRAY, marginTop: 4, lineHeight: 1.3, minHeight: 26 }}>
                        {p.desc}
                      </p>
                    </div>

                    {/* Miniature real-time canvas container */}
                    <div style={{ height: 110, width: "100%", position: "relative", marginTop: 8, marginBottom: 8 }}>
                      <MiniChart 
                        sales={filteredSales} 
                        metric={p.metric} 
                        group={p.group} 
                        type={p.type} 
                        colors={COLORS} 
                      />
                    </div>

                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 4 }}>
                      <Badge text={p.metric} color="gold" />
                      <Badge text={`by ${p.group}`} color="gray" />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div>
          {/* CHART PLAYGROUND PANEL */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr", lg: "3fr 1fr", gap: 20, marginBottom: 20 }}>
            
            {/* INTERACTIVE PLAYGROUND CHART VIEW */}
            <Card gold style={{ minHeight: 400, display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10, borderBottom: "1.5px solid rgba(197, 155, 39, 0.15)", pb: 10, mb: 14 }}>
                <div>
                  <div style={{ color: GOLD, fontSize: 10, fontWeight: 800, letterSpacing: 1.5, textTransform: "uppercase" }}>
                    Interactive BI Engine
                  </div>
                  <h3 style={{ color: BLACK, fontSize: 17, fontWeight: 900, marginTop: 2 }}>
                    Plotted: {activeMetric} segmented by {activeGroupBy} ({chartType} View)
                  </h3>
                </div>
                <div style={{ fontSize: 11, color: GRAY, alignSelf: "center" }}>
                  Active dataset: <b>{filteredSales.length} bookings</b>
                </div>
              </div>

              {/* Interactive Form Selection */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, marginBottom: 16, background: "rgba(197, 155, 39, 0.04)", padding: 12, borderRadius: 12 }}>
                <FInput 
                  label="1. Metric to Measure" 
                  type="select" 
                  value={activeMetric} 
                  onChange={setActiveMetric}
                  options={["Revenue", "Count", "Avg Value", "Max Value", "Completed", "Pending"]}
                />
                <FInput 
                  label="2. Group / Dimension" 
                  type="select" 
                  value={activeGroupBy} 
                  onChange={setActiveGroupBy}
                  options={["Daily", "Weekly", "Monthly", "Hourly", "Weekday", "Pincode", "Staff", "Team"]}
                />
                <FInput 
                  label="3. Visual Presentation" 
                  type="select" 
                  value={chartType} 
                  onChange={setChartType}
                  options={["Area", "Vertical Bar", "Horizontal Bar", "Line", "Pie", "Composed", "Radar"]}
                />
              </div>

              {/* Chart Stage Canvas Sizing */}
              <div style={{ flex: 1, width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
                <div style={{ minWidth: 500, height: 280 }}>
                  {chartData.length === 0 ? (
                    <div style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", color: GRAY, fontSize: 13 }}>
                      No data points found matching the selected parameters. Add sales or modify filters.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      {chartType === "Area" ? (
                        <AreaChart data={chartData}>
                          <defs>
                            <linearGradient id="anPlayGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={GOLD} stopOpacity={0.4} />
                              <stop offset="95%" stopColor={GOLD} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#64748b" }} />
                          <YAxis tick={{ fontSize: 9, fill: "#64748b" }} tickFormatter={(v) => activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmt(v) : v} />
                          <Tooltip formatter={(v: number) => [activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmtF(v) : v, activeMetric]} />
                          <Area type="monotone" dataKey="value" stroke={GOLD} fill="url(#anPlayGrad)" strokeWidth={2.5} />
                        </AreaChart>
                      ) : chartType === "Vertical Bar" ? (
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#64748b" }} />
                          <YAxis tick={{ fontSize: 9, fill: "#64748b" }} tickFormatter={(v) => activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmt(v) : v} />
                          <Tooltip formatter={(v: number) => [activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmtF(v) : v, activeMetric]} />
                          <Bar dataKey="value" fill={GOLD} radius={[4, 4, 0, 0]}>
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      ) : chartType === "Horizontal Bar" ? (
                        <BarChart data={chartData} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis type="number" tick={{ fontSize: 9, fill: "#64748b" }} tickFormatter={(v) => activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmt(v) : v} />
                          <YAxis type="category" dataKey="label" tick={{ fontSize: 9, fill: "#64748b" }} width={80} />
                          <Tooltip formatter={(v: number) => [activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmtF(v) : v, activeMetric]} />
                          <Bar dataKey="value" fill={BLUE} radius={[0, 4, 4, 0]}>
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      ) : chartType === "Line" ? (
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#64748b" }} />
                          <YAxis tick={{ fontSize: 9, fill: "#64748b" }} tickFormatter={(v) => activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmt(v) : v} />
                          <Tooltip formatter={(v: number) => [activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmtF(v) : v, activeMetric]} />
                          <Line type="monotone" dataKey="value" stroke={GOLD} strokeWidth={3} dot={{ r: 4, stroke: GOLD, strokeWidth: 2, fill: "#fff" }} activeDot={{ r: 6 }} />
                        </LineChart>
                      ) : chartType === "Pie" ? (
                        <PieChart>
                          <Pie
                            data={chartData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            dataKey="value"
                            nameKey="label"
                            label={(e) => `${e.label}: ${activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmt(e.value) : e.value}`}
                            labelLine={false}
                          >
                            {chartData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v: number) => activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmtF(v) : v} />
                        </PieChart>
                      ) : chartType === "Composed" ? (
                        <ComposedChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#64748b" }} />
                          <YAxis tick={{ fontSize: 9, fill: "#64748b" }} tickFormatter={(v) => activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmt(v) : v} />
                          <Tooltip formatter={(v: number) => [activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmtF(v) : v, activeMetric]} />
                          <Bar dataKey="value" fill={GOLD} radius={[4, 4, 0, 0]} />
                          <Line type="monotone" dataKey="secondaryValue" stroke={PURPLE} strokeWidth={2} dot={{ r: 3 }} />
                        </ComposedChart>
                      ) : (
                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                          <PolarGrid stroke="#e2e8f0" />
                          <PolarAngleAxis dataKey="label" tick={{ fontSize: 9, fill: "#64748b" }} />
                          <PolarRadiusAxis angle={30} tick={{ fontSize: 8 }} />
                          <Radar name={activeMetric} dataKey="value" stroke={GOLD} fill={GOLD} fillOpacity={0.3} />
                          <Tooltip formatter={(v: number) => activeMetric.includes("Revenue") || activeMetric.includes("Value") ? fmtF(v) : v} />
                        </RadarChart>
                      )}
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* EXECUTIVE PRESET PORTFOLIO - THE 40 ADVANCED GRAPHS SECTION */}
          <Card>
            <div style={{ borderBottom: "1.5px solid rgba(197, 155, 39, 0.15)", pb: 10, mb: 16 }}>
              <div style={{ color: GOLD, fontSize: 10, fontWeight: 800, letterSpacing: 1.5, textTransform: "uppercase" }}>
                BI Preset Library
              </div>
              <h3 style={{ color: BLACK, fontSize: 17, fontWeight: 900, marginTop: 2 }}>
                💼 Portfolios of 40 Predefined Advanced Graph Presets
              </h3>
              <p style={{ fontSize: 12, color: GRAY, marginTop: 2 }}>
                Click any of the 40 preset cards below to auto-configure the active playground engine with customized dimensions, metrics, and chart styles.
              </p>
            </div>

            {/* Tab switchers */}
            <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto" }}>
              {[
                ["Temporal", "⏳ Temporal cyclicity (10)"],
                ["Regional", "📍 Regional shares (10)"],
                ["Staff", "👥 Staff leaderboard (10)"],
                ["Efficiency", "⚡ Capacity efficiency (10)"]
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setActivePresetTab(key)}
                  style={{
                    background: activePresetTab === key ? "rgba(197, 155, 39, 0.12)" : "transparent",
                    border: activePresetTab === key ? `1.5px solid ${GOLD}` : "1.5px solid #e2e8f0",
                    borderRadius: 12,
                    padding: "8px 14px",
                    fontSize: 12,
                    fontWeight: activePresetTab === key ? "bold" : "normal",
                    color: activePresetTab === key ? GOLD : BLACK,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    outline: "none"
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Presets Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
              {PRESETS[activePresetTab].map((p, idx) => {
                const isSelected = activeMetric === p.metric && activeGroupBy === p.group && chartType === p.type;
                return (
                  <div
                    key={idx}
                    onClick={() => handleApplyPreset(p)}
                    style={{
                      background: isSelected ? GOLDP : "#FFFFFF",
                      border: isSelected ? `2px solid ${GOLD}` : "1.5px solid #f1f5f9",
                      borderRadius: 14,
                      padding: 14,
                      cursor: "pointer",
                      transition: "all 0.18s",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between"
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 6 }}>
                        <h4 style={{ fontSize: 13, fontWeight: 800, color: BLACK, margin: 0 }}>
                          Preset {idx + 1}: {p.title}
                        </h4>
                        <span style={{ fontSize: 9, padding: "2px 5px", borderRadius: 4, background: "#f1f5f9", fontWeight: "bold", color: GRAY }}>
                          {p.type}
                        </span>
                      </div>
                      <p style={{ fontSize: 11, color: GRAY, marginTop: 4, lineHeight: 1.4 }}>
                        {p.desc}
                      </p>
                    </div>
                    <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 8 }}>
                      <Badge text={p.metric} color="gold" />
                      <Badge text={`by ${p.group}`} color="gray" />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
