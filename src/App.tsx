import React, { useState, useEffect } from "react";
import { User, Sale, Team } from "./types";
import { INIT_USERS, INIT_TEAMS, generateSeedSales } from "./data";

// Sub-component imports
import { LoginPage } from "./components/LoginPage";
import { FoDashboard } from "./components/FoDashboard";
import { TlDashboard } from "./components/TlDashboard";
import { AdminDashboard } from "./components/AdminDashboard";
import { SalesPage } from "./components/SalesPage";
import { ReportsPage } from "./components/ReportsPage";
import { AnalyticsPage } from "./components/AnalyticsPage";
import { TeamsPage } from "./components/TeamsPage";
import { EmployeesPage } from "./components/EmployeesPage";
import { TargetsPage } from "./components/TargetsPage";
import { SettingsPage } from "./components/SettingsPage";
import { MeetContactsPage } from "./components/MeetContactsPage";
import { ChatPage } from "./components/ChatPage";

// Shared primitive imports
import { LiveClock, Badge, Av, Toast, ToastInfo, GOLD, GOLDL, BLACK, GRAY } from "./components/UI";
import { pct, getRelativeDates } from "./utils";

// Real-time Database imports
import { 
  initRealtimeSync, 
  dbSaveUser, 
  dbDeleteUser, 
  dbSaveTeam, 
  dbDeleteTeam, 
  dbSaveSale, 
  dbDeleteSale,
  dbSaveSettings 
} from "./firebase";

/* ═══════════════════════════════════════════════════════════
   NAVIGATION MAP BY ROLE ACCESS RIGHTS (WITH CHAT & MEET)
   ═══════════════════════════════════════════════════════════ */
const NAV_MAP = {
  Admin: [
    ["📊", "Dashboard"],
    ["💰", "Sales Log"],
    ["💬", "Real-Time Chat"],
    ["🤝", "Meet & Contacts"],
    ["📋", "Report Builder"],
    ["📈", "Analytics Hub"],
    ["🏢", "Territories"],
    ["👥", "Staff Directory"],
    ["🎯", "Target Quotas"],
    ["⚙️", "Settings Hub"],
  ],
  TL: [
    ["📊", "Dashboard"],
    ["💰", "Sales Log"],
    ["💬", "Real-Time Chat"],
    ["🤝", "Meet & Contacts"],
    ["📋", "Report Builder"],
    ["📈", "Analytics Hub"],
    ["🏢", "Territories"],
    ["👥", "My Territory Staff"],
  ],
  FO: [
    ["📊", "Dashboard"],
    ["💰", "Sales Log"],
    ["💬", "Real-Time Chat"],
    ["🤝", "Meet & Contacts"],
    ["📋", "Report Builder"],
    ["📈", "Analytics Hub"],
  ],
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("nammacart_session");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {}
    }
    return null;
  });
  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<ToastInfo | null>(null);

  // Corporate global configurations
  const [companyName, setCompanyName] = useState(() => {
    return localStorage.getItem("nammacart_company_name") || "Namma Cart";
  });
  const [companyTagline, setCompanyTagline] = useState(() => {
    return localStorage.getItem("nammacart_company_tagline") || "B2B Wholesale Groceries";
  });
  const [companyLogo, setCompanyLogo] = useState(() => {
    return localStorage.getItem("nammacart_company_logo") || "";
  });
  const [globalTarget, setGlobalTarget] = useState(435000);

  // Track isMobile for responsive layout
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 1024);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Sync session
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("nammacart_session", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("nammacart_session");
    }
  }, [currentUser]);

  // Lazy seed states
  const [users, setUsers] = useState<User[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);

  // BIND FIRESTORE REAL-TIME SYNCHRONIZATION
  useEffect(() => {
    const unsubs = initRealtimeSync(setUsers, setTeams, setSales, {
      setCompanyName,
      setCompanyTagline,
      setCompanyLogo,
      setGlobalTarget: (v) => {
        setGlobalTarget(v);
        localStorage.setItem("nammacart_global_target_d", String(v));
      }
    });
    return () => unsubs.forEach((unsub) => unsub());
  }, []);

  if (!currentUser) {
    return (
      <LoginPage
        onLogin={(u) => {
          setCurrentUser(u);
          setActivePage("Dashboard");
          setToast({ message: `Logged in successfully as ${u.name}!`, type: "success" });
        }}
        users={users.length > 0 ? users : INIT_USERS}
        companyName={companyName}
        companyTagline={companyTagline}
        companyLogo={companyLogo}
      />
    );
  }

  // Intercept state dispatches to write dynamically to Firestore
  const handleSetUsers: React.Dispatch<React.SetStateAction<User[]>> = (action) => {
    setUsers((prev) => {
      const next = typeof action === "function" ? action(prev) : action;
      next.forEach((user) => {
        const oldUser = prev.find((u) => u.id === user.id);
        if (!oldUser || JSON.stringify(oldUser) !== JSON.stringify(user)) {
          dbSaveUser(user);
        }
      });
      prev.forEach((user) => {
        if (!next.some((u) => u.id === user.id)) {
          dbDeleteUser(user.id);
        }
      });
      return next;
    });
  };

  const handleSetTeams: React.Dispatch<React.SetStateAction<Team[]>> = (action) => {
    setTeams((prev) => {
      const next = typeof action === "function" ? action(prev) : action;
      next.forEach((team) => {
        const oldTeam = prev.find((t) => t.id === team.id);
        if (!oldTeam || JSON.stringify(oldTeam) !== JSON.stringify(team)) {
          dbSaveTeam(team);
        }
      });
      prev.forEach((team) => {
        if (!next.some((t) => t.id === team.id)) {
          dbDeleteTeam(team.id);
        }
      });
      return next;
    });
  };

  const handleSetSales: React.Dispatch<React.SetStateAction<Sale[]>> = (action) => {
    setSales((prev) => {
      const next = typeof action === "function" ? action(prev) : action;
      next.forEach((sale) => {
        const oldSale = prev.find((s) => s.id === sale.id);
        if (!oldSale || JSON.stringify(oldSale) !== JSON.stringify(sale)) {
          dbSaveSale(sale);
        }
      });
      prev.forEach((sale) => {
        if (!next.some((s) => s.id === sale.id)) {
          dbDeleteSale(sale.id);
        }
      });
      return next;
    });
  };

  // Define navigational menu tabs allowed
  const navItems = NAV_MAP[currentUser.role] || NAV_MAP.FO;

  const handleAddSale = async (newSale: Sale) => {
    await dbSaveSale(newSale);
    setToast({
      message: `Invoice ${newSale.orderId} registered — Total value: ₹${newSale.invoiceValue.toLocaleString("en-IN")}`,
      type: "success",
    });
  };

  const renderActiveView = () => {
    const commonProps = {
      cu: currentUser,
      sales,
      users,
      setUsers: handleSetUsers,
      setSales: handleSetSales,
      teams,
      setTeams: handleSetTeams,
      onAdd: handleAddSale,
    };

    switch (activePage) {
      case "Dashboard":
        if (currentUser.role === "Admin") {
          return <AdminDashboard {...commonProps} />;
        } else if (currentUser.role === "TL") {
          return <TlDashboard {...commonProps} />;
        } else {
          return <FoDashboard {...commonProps} />;
        }
      case "Sales Log":
        return <SalesPage cu={currentUser} sales={sales} setSales={handleSetSales} users={users} teams={teams} />;
      case "Real-Time Chat":
        return <ChatPage cu={currentUser} />;
      case "Meet & Contacts":
        return <MeetContactsPage cu={currentUser} users={users} />;
      case "Report Builder":
        return <ReportsPage cu={currentUser} sales={sales} users={users} />;
      case "Analytics Hub":
        return <AnalyticsPage cu={currentUser} sales={sales} users={users} teams={teams} />;
      case "Territories":
        return <TeamsPage sales={sales} users={users} teams={teams} setTeams={handleSetTeams} />;
      case "Staff Directory":
      case "My Territory Staff":
        return <EmployeesPage cu={currentUser} users={users} setUsers={handleSetUsers} teams={teams} />;
      case "Target Quotas":
        return <TargetsPage users={users} setUsers={handleSetUsers} teams={teams} setTeams={handleSetTeams} />;
      case "Settings Hub":
        return (
          <SettingsPage
            cu={currentUser}
            setUsers={handleSetUsers}
            setCurrentUser={setCurrentUser}
            companyName={companyName}
            setCompanyName={setCompanyName}
            companyTagline={companyTagline}
            setCompanyTagline={setCompanyTagline}
            companyLogo={companyLogo}
            setCompanyLogo={setCompanyLogo}
          />
        );
      default:
        return (
          <div style={{ padding: 40, textAlign: "center", color: GRAY }}>
            This workspace page is under construction. Choose another tab in the navigation menu.
          </div>
        );
    }
  };

  // Compute live today percent hits for header indicator
  const { TODAY } = getRelativeDates();
  const todayRevenue = sales.filter((s) => s.date === TODAY).reduce((acc, s) => acc + s.invoiceValue, 0);
  const todayPercentageLabel = `${pct(todayRevenue, globalTarget)}%`;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F8FAFC",
        color: BLACK,
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        display: "flex",
        position: "relative",
        overflowX: "hidden",
      }}
    >
      {/* Dynamic slide-in sidebars backdrops */}
      {isMobile && sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.4)",
            backdropFilter: "blur(4px)",
            zIndex: 1000,
          }}
        />
      )}

      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      {/* Corporate Left Sidebar Menu */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          height: "100vh",
          width: 240,
          background: "#FFFFFF",
          borderRight: "1px solid rgba(197, 155, 39, 0.2)",
          transform: isMobile ? (sidebarOpen ? "translateX(0)" : "translateX(-240px)") : "none",
          transition: "transform .28s cubic-bezier(.4, 0, .2, 1)",
          zIndex: isMobile ? 2000 : 900,
          display: "flex",
          flexDirection: "column",
          boxShadow: "4px 0 20px rgba(15, 23, 42, 0.05)",
        }}
      >
        {/* Sidebar Header Brand */}
        <div style={{ padding: "20px 16px 16px", borderBottom: "1px solid rgba(197, 155, 39, 0.15)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 13,
                background: companyLogo ? "#FFFFFF" : `linear-gradient(135deg, ${GOLD}, ${GOLDL})`,
                border: companyLogo ? `1px solid rgba(197, 155, 39, 0.15)` : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: companyLogo ? 0 : 22,
                boxShadow: `0 4px 14px rgba(197, 155, 39, 0.25)`,
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {companyLogo ? (
                <img
                  src={companyLogo}
                  alt="Logo"
                  referrerPolicy="no-referrer"
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
              ) : (
                "🛒"
              )}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: BLACK, fontWeight: 900, fontSize: 14, letterSpacing: -0.3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {companyName}
              </div>
              <div style={{ color: GOLD, fontSize: 9, letterSpacing: 0.8, textTransform: "uppercase", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {companyTagline}
              </div>
            </div>
            {isMobile && (
              <button
                onClick={() => setSidebarOpen(false)}
                style={{
                  background: "rgba(15, 23, 42, 0.05)",
                  border: "none",
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  color: GRAY,
                  fontSize: 14,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* User Card */}
        <div style={{ padding: "12px 16px", borderBottom: "1px solid rgba(197, 155, 39, 0.15)", background: "rgba(197, 155, 39, 0.04)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Av name={currentUser.name} size={36} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  color: BLACK,
                  fontWeight: 700,
                  fontSize: 12,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {currentUser.name}
              </div>
              <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 2 }}>
                <Badge text={currentUser.role} color="gold" />
                <span style={{ color: GRAY, fontSize: 9 }}>{currentUser.empId}</span>
              </div>
              <div style={{ fontSize: 10, color: GOLD, marginTop: 2 }}>{currentUser.team}</div>
            </div>
          </div>
        </div>

        {/* Navigation list */}
        <nav style={{ flex: 1, padding: "10px 10px", overflowY: "auto" }}>
          {navItems.map(([icon, label]) => {
            const isActive = activePage === label;
            return (
              <button
                key={label}
                onClick={() => {
                  setActivePage(label);
                  if (isMobile) setSidebarOpen(false);
                }}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  gap: 11,
                  padding: "10px 13px",
                  marginBottom: 3,
                  background: isActive ? "rgba(197, 155, 39, 0.12)" : "transparent",
                  border: isActive ? `1.5px solid rgba(197, 155, 39, 0.3)` : "1px solid transparent",
                  borderRadius: 11,
                  color: isActive ? GOLD : "#475569",
                  fontSize: 13,
                  fontWeight: isActive ? 800 : 500,
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "all 0.15s",
                  outline: "none",
                }}
              >
                <span style={{ fontSize: 16, width: 20, textAlign: "center", flexShrink: 0 }}>{icon}</span>
                <span>{label}</span>
                {isActive && (
                  <div
                    style={{
                      marginLeft: "auto",
                      width: 5,
                      height: 5,
                      borderRadius: "50%",
                      background: GOLD,
                      boxShadow: `0 0 6px ${GOLD}`,
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Logout Card */}
        <div style={{ padding: "10px 10px 18px", borderTop: "1px solid rgba(197, 155, 39, 0.15)" }}>
          <button
            onClick={() => {
              setCurrentUser(null);
              setActivePage("Dashboard");
            }}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              padding: "10px 13px",
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid rgba(239, 68, 68, 0.15)",
              borderRadius: 11,
              color: "#dc2626",
              fontWeight: 800,
              cursor: "pointer",
              transition: "background .15s",
            }}
          >
            🚪 Log Out staff Session
          </button>
          <div style={{ textAlign: "center", color: GRAY, fontSize: 9, marginTop: 10, fontWeight: 700 }}>
            v3.2 · Live Workspace DB
          </div>
        </div>
      </div>

      {/* Main Consolidated Body of view */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          paddingLeft: isMobile ? 0 : 240,
          paddingBottom: isMobile ? 70 : 0, // safe area spacing for sticky bottom bar on mobile
          transition: "padding-left .28s ease",
        }}
      >
        {/* Sticky top-bar Header */}
        <header
          style={{
            position: "sticky",
            top: 0,
            background: "rgba(255, 255, 255, 0.9)",
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            borderBottom: "1px solid rgba(197, 155, 39, 0.15)",
            padding: "12px 24px",
            zIndex: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {isMobile && (
              <button
                onClick={() => setSidebarOpen(true)}
                style={{
                  background: "#FFFFFF",
                  border: "1px solid rgba(197, 155, 39, 0.25)",
                  borderRadius: 8,
                  padding: "8px 12px",
                  cursor: "pointer",
                  fontWeight: 800,
                  color: BLACK,
                  fontSize: 14,
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                ☰ <span style={{ fontSize: 12 }}>Menu</span>
              </button>
            )}
            <h1 style={{ fontSize: 16, fontWeight: 900, color: BLACK, margin: 0 }}>{activePage}</h1>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* Today's Target progress hit pill */}
            <div
              style={{
                background: "rgba(16, 185, 129, 0.12)",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                color: "#059669",
                borderRadius: 20,
                padding: "4px 12px",
                fontSize: 11,
                fontWeight: 800,
                display: "flex",
                alignItems: "center",
                gap: 5,
              }}
              title="Today's live corporate billing run-rate progress"
            >
              <span style={{ fontSize: 12 }}>📈</span> Today: <b>{todayPercentageLabel} Target</b>
            </div>

            <LiveClock />
          </div>
        </header>

        {/* Dynamic Breadcrumbs bar */}
        <div style={{ padding: "10px 24px 0", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span style={{ fontSize: 11, color: GOLD, fontWeight: 700 }}>Namma Cart Command</span>
          <span style={{ fontSize: 11, color: "#d1d5db" }}>›</span>
          <span style={{ fontSize: 11, color: GRAY, fontWeight: 700 }}>{activePage}</span>
          {currentUser.role !== "Admin" && (
            <span
              style={{
                marginLeft: 8,
                padding: "2px 8px",
                background: "rgba(197, 155, 39, 0.1)",
                border: "1px solid rgba(197, 155, 39, 0.2)",
                borderRadius: 6,
                fontSize: 10,
                color: GOLD,
                fontWeight: 700,
              }}
            >
              👁️ {currentUser.role === "FO" ? "Personal Scope Only" : `Scoped Team: ${currentUser.team}`}
            </span>
          )}
        </div>

        {/* Active main screen panels */}
        <main
          style={{
            flex: 1,
            padding: "14px 24px 30px",
            maxWidth: 1440,
            width: "100%",
            margin: "0 auto",
            boxSizing: "border-box",
          }}
        >
          {renderActiveView()}
        </main>
      </div>

      {/* MOBILE STICKY BOTTOM NAVIGATION BAR */}
      {isMobile && (
        <div
          style={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            height: 62,
            background: "#FFFFFF",
            borderTop: "1.5px solid rgba(197, 155, 39, 0.18)",
            boxShadow: "0 -4px 14px rgba(15, 23, 42, 0.08)",
            display: "flex",
            justifyContent: "space-around",
            alignItems: "center",
            zIndex: 1500,
            paddingBottom: "env(safe-area-inset-bottom)"
          }}
        >
          {[
            ["📊", "Dashboard", "Dashboard"],
            ["💰", "Sales Log", "Sales Log"],
            ["💬", "Chat", "Real-Time Chat"],
            ["🤝", "Meet", "Meet & Contacts"],
            ["☰", "Menu", "TOGGLE_SIDEBAR"]
          ].map(([icon, label, targetPage]) => {
            const isActive = activePage === targetPage;
            return (
              <button
                key={label}
                onClick={() => {
                  if (targetPage === "TOGGLE_SIDEBAR") {
                    setSidebarOpen(true);
                  } else {
                    setActivePage(targetPage);
                  }
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 3,
                  color: isActive ? GOLD : "#64748b",
                  cursor: "pointer",
                  padding: "4px 8px"
                }}
              >
                <span style={{ fontSize: 19, color: isActive ? GOLD : "#64748b" }}>{icon}</span>
                <span style={{ fontSize: 10, fontWeight: isActive ? 800 : 500 }}>{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
