import React, { useState, useEffect } from "react";
import { User } from "../types";
import { 
  Card, 
  SecHead, 
  Btn, 
  FInput, 
  Badge, 
  Av, 
  Toast, 
  ToastInfo, 
  GOLD, 
  GOLDL,
  GOLDP, 
  BLACK, 
  GRAY, 
  GREEN, 
  RED, 
  BLUE 
} from "./UI";
import { 
  googleSignIn, 
  logout, 
  getAccessToken, 
  dbSaveMeet, 
  dbDeleteMeet, 
  subscribeToMeets,
  PlannedMeet 
} from "../firebase";
import { User as FirebaseUser } from "firebase/auth";

interface MeetContactsPageProps {
  cu: User;
  users: User[];
}

export function MeetContactsPage({ cu, users }: MeetContactsPageProps) {
  const [token, setToken] = useState<string | null>(null);
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [toast, setToast] = useState<ToastInfo | null>(null);

  // Scheduled meets state
  const [meets, setMeets] = useState<PlannedMeet[]>([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  // New Meet Form States
  const [meetTitle, setMeetTitle] = useState("Daily Morning Sync");
  const [meetTeam, setMeetTeam] = useState(cu.role === "Admin" ? "All Teams" : cu.team);
  const [meetDate, setMeetDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [meetTime, setMeetTime] = useState("09:00 AM");
  const [meetNotes, setMeetNotes] = useState("");
  const [creatingMeet, setCreatingMeet] = useState(false);

  // Google Contacts States
  const [contacts, setContacts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(false);

  // Subscribe to real-time scheduled meets
  useEffect(() => {
    const unsub = subscribeToMeets((fetchedMeets) => {
      // Filter meets for FOs: show only their team or "All Teams"
      if (cu.role === "FO") {
        setMeets(fetchedMeets.filter(m => m.team === cu.team || m.team === "All Teams"));
      } else if (cu.role === "TL") {
        setMeets(fetchedMeets.filter(m => m.team === cu.team || m.team === "All Teams" || m.createdBy === cu.id));
      } else {
        setMeets(fetchedMeets);
      }
    });
    return () => unsub();
  }, [cu]);

  // Handle Sign-In with Google to get Access Token
  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setToken(res.accessToken);
        setGoogleUser(res.user);
        setToast({ message: "Connected to Google Workspace successfully!", type: "success" });
        fetchGoogleContacts(res.accessToken);
      }
    } catch (e: any) {
      console.error(e);
      setToast({ message: "Workspace Connection Failed. Please retry.", type: "error" });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    setToken(null);
    setGoogleUser(null);
    setContacts([]);
    setToast({ message: "Disconnected from Google Workspace.", type: "warning" });
  };

  // Fetch Contacts from Google People API
  const fetchGoogleContacts = async (accessToken: string) => {
    setLoadingContacts(true);
    try {
      const res = await fetch(
        "https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=50",
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );
      if (res.ok) {
        const data = await res.json();
        const connections = data.connections || [];
        setContacts(connections);
      } else {
        console.error("Failed to fetch Google Contacts:", await res.text());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingContacts(false);
    }
  };

  // Generate a Google Meet space link using the Meet API (POST https://meet.googleapis.com/v2/spaces)
  const handleCreateMeetSpace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setToast({ message: "Please connect your Google Account first.", type: "error" });
      return;
    }

    setCreatingMeet(true);
    try {
      // Call Google Meet API to create a live meeting space
      const res = await fetch("https://meet.googleapis.com/v2/spaces", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({})
      });

      let meetLink = "";
      if (res.ok) {
        const spaceData = await res.json();
        meetLink = spaceData.meetingUri || spaceData.name || "";
      } else {
        console.warn("Meet API returned non-OK. Falling back to Calendar quicklink.");
        // Fallback calendar quicklink
        meetLink = `https://meet.google.com/new?hs=180&authuser=${googleUser?.email || "0"}`;
      }

      // Save scheduled meet to Firestore
      const newMeet: PlannedMeet = {
        id: "M" + Date.now(),
        title: meetTitle,
        team: meetTeam,
        createdBy: cu.id,
        createdByName: cu.name,
        date: meetDate,
        time: meetTime,
        meetLink: meetLink || `https://meet.google.com/new`,
        notes: meetNotes
      };

      await dbSaveMeet(newMeet);
      setToast({ message: `Google Meet space created & synced for ${meetTeam}!`, type: "success" });
      setShowScheduleModal(false);
      setMeetTitle("Daily Morning Sync");
      setMeetNotes("");
    } catch (err) {
      console.error("Failed to create Google Meet space:", err);
      setToast({ message: "Failed to generate Google Meet link.", type: "error" });
    } finally {
      setCreatingMeet(false);
    }
  };

  // Delete meet with explicit user confirmation
  const handleDeleteMeet = async (meet: PlannedMeet) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel the scheduled Google Meet: "${meet.title}"?`
    );
    if (confirmed) {
      await dbDeleteMeet(meet.id);
      setToast({ message: "Meeting cancelled.", type: "warning" });
    }
  };

  // Parse Contacts for searching
  const filteredContacts = contacts.filter((c) => {
    const name = c.names?.[0]?.displayName || "";
    const email = c.emailAddresses?.[0]?.value || "";
    const phone = c.phoneNumbers?.[0]?.value || "";
    const term = searchQuery.toLowerCase();
    return (
      name.toLowerCase().includes(term) ||
      email.toLowerCase().includes(term) ||
      phone.toLowerCase().includes(term)
    );
  });

  return (
    <div style={{ paddingBottom: 60 }}>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      {/* Workspace Authentication Row */}
      <Card gold style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 14 }}>
          <div>
            <SecHead title="🤝 Google Workspace Integration" />
            <p style={{ fontSize: 13, color: GRAY, marginTop: -4 }}>
              Authenticate with Google to schedule live Google Meet spaces, sync calendars, and browse your Google Contacts directory.
            </p>
          </div>
          <div>
            {googleUser ? (
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: BLACK }}>{googleUser.displayName || "Connected"}</div>
                  <div style={{ fontSize: 10, color: GOLD, fontWeight: 700 }}>{googleUser.email}</div>
                </div>
                {googleUser.photoURL ? (
                  <img 
                    src={googleUser.photoURL} 
                    alt="avatar" 
                    referrerPolicy="no-referrer"
                    style={{ width: 38, height: 38, borderRadius: "50%", border: `1.5px solid ${GOLD}` }} 
                  />
                ) : (
                  <Av name={googleUser.displayName || "G"} size={38} />
                )}
                <Btn variant="outline" size="sm" onClick={handleGoogleLogout}>Disconnect</Btn>
              </div>
            ) : (
              <button 
                onClick={handleGoogleLogin} 
                disabled={isLoggingIn}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: "#FFFFFF",
                  border: "1px solid #dadce0",
                  borderRadius: 10,
                  padding: "8px 16px",
                  fontSize: 13,
                  fontWeight: 700,
                  color: "#3c4043",
                  cursor: "pointer",
                  boxShadow: "0 1px 3px rgba(60,64,67,0.08)",
                  transition: "background-color 0.2s"
                }}
              >
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: "block", width: 18, height: 18 }}>
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
                <span>Connect Google Workspace</span>
              </button>
            )}
          </div>
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 }}>
        
        {/* GOOGLE MEET SCHEDULER */}
        <Card>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <SecHead title="📹 Active Scheduled Meets" />
            {cu.role !== "FO" && (
              <Btn 
                size="sm" 
                onClick={() => {
                  if (!token) {
                    setToast({ message: "Please connect your Google Account first.", type: "error" });
                    return;
                  }
                  setShowScheduleModal(true);
                }}
              >
                ＋ Schedule Meet
              </Btn>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 400, overflowY: "auto" }}>
            {meets.length === 0 ? (
              <div style={{ padding: 24, textAlign: "center", color: GRAY, fontSize: 13, background: "#fafafa", borderRadius: 12 }}>
                No active scheduled Google Meets found for your division.
              </div>
            ) : (
              meets.map((m) => (
                <div 
                  key={m.id}
                  style={{
                    padding: 14,
                    background: "#FAFAFA",
                    border: "1px solid rgba(197, 155, 39, 0.15)",
                    borderRadius: 14,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <span style={{ fontSize: 10, fontWeight: 800, color: GOLD, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        {m.team} Sync
                      </span>
                      <h4 style={{ fontSize: 14, fontWeight: 900, color: BLACK, marginTop: 2 }}>{m.title}</h4>
                    </div>
                    {cu.id === m.createdBy && (
                      <button 
                        onClick={() => handleDeleteMeet(m)}
                        style={{ color: RED, border: "none", background: "none", cursor: "pointer", fontSize: 12 }}
                      >
                        ✕ Cancel
                      </button>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 12, fontSize: 11, color: GRAY, marginTop: 2 }}>
                    <span>🗓️ {m.date}</span>
                    <span>🕒 {m.time}</span>
                    <span>👤 By {m.createdByName}</span>
                  </div>

                  {m.notes && (
                    <p style={{ fontSize: 11, color: GRAY, background: "#fff", padding: "6px 8px", borderRadius: 8, border: "1.5px solid #f0f0f0", margin: "4px 0" }}>
                      📝 <b>Notes:</b> {m.notes}
                    </p>
                  )}

                  <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                    <a 
                      href={m.meetLink} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      style={{
                        flex: 1,
                        background: `linear-gradient(135deg, ${GOLD}, ${GOLDL})`,
                        color: "#FFFFFF",
                        textAlign: "center",
                        padding: "8px 12px",
                        borderRadius: 10,
                        fontSize: 12,
                        fontWeight: 800,
                        textDecoration: "none",
                        boxShadow: `0 4px 10px rgba(197, 155, 39, 0.2)`
                      }}
                    >
                      🟢 Join Google Meet
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* GOOGLE CONTACTS DIRECTORY */}
        <Card>
          <SecHead title="👥 Google Contacts Sync" />
          <p style={{ fontSize: 12, color: GRAY, marginTop: -4, marginBottom: 12 }}>
            Search your synced Google Connections and directly call, WhatsApp, or import them as members.
          </p>

          {!token ? (
            <div style={{ padding: 24, textAlign: "center", color: GRAY, fontSize: 13, background: "#fafafa", borderRadius: 12 }}>
              Please connect your Google Workspace account to sync and load contacts.
            </div>
          ) : (
            <div>
              <input 
                type="text"
                placeholder="Search by name, phone, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 14px",
                  borderRadius: 11,
                  border: "1px solid rgba(197, 155, 39, 0.25)",
                  fontSize: 13,
                  outline: "none",
                  marginBottom: 12,
                  boxSizing: "border-box"
                }}
              />

              {loadingContacts ? (
                <div style={{ padding: 24, textAlign: "center", color: GOLD, fontSize: 13 }}>
                  Syncing your Google Contacts...
                </div>
              ) : filteredContacts.length === 0 ? (
                <div style={{ padding: 24, textAlign: "center", color: GRAY, fontSize: 13 }}>
                  No contacts found matching "{searchQuery}".
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 320, overflowY: "auto", paddingRight: 4 }}>
                  {filteredContacts.map((c, i) => {
                    const name = c.names?.[0]?.displayName || "No Name";
                    const email = c.emailAddresses?.[0]?.value || "No Email";
                    const phone = c.phoneNumbers?.[0]?.value || "";
                    const normalizedPhone = phone.replace(/\D/g, "");

                    return (
                      <div 
                        key={i}
                        style={{
                          padding: 10,
                          background: "#fff",
                          border: "1.5px solid #f1f1f1",
                          borderRadius: 11,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10
                        }}
                      >
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 800, color: BLACK, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {name}
                          </div>
                          {phone && (
                            <div style={{ fontSize: 11, color: GRAY, marginTop: 1 }}>📱 {phone}</div>
                          )}
                          {email && email !== "No Email" && (
                            <div style={{ fontSize: 10, color: GOLD, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>📧 {email}</div>
                          )}
                        </div>
                        
                        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                          {phone && (
                            <>
                              <a 
                                href={`tel:${phone}`}
                                style={{
                                  width: 28,
                                  height: 28,
                                  borderRadius: 8,
                                  background: "#f0fdf4",
                                  border: "1px solid #bbf7d0",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  color: GREEN,
                                  textDecoration: "none",
                                  fontSize: 12
                                }}
                              >
                                📞
                              </a>
                              <a 
                                href={`https://wa.me/${normalizedPhone.startsWith("91") ? normalizedPhone : "91" + normalizedPhone}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  width: 28,
                                  height: 28,
                                  borderRadius: 8,
                                  background: "#ecfdf5",
                                  border: "1px solid #a7f3d0",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  color: GREEN,
                                  textDecoration: "none",
                                  fontSize: 13
                                }}
                              >
                                💬
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Card>

      </div>

      {/* SCHEDULE MEETING MODAL */}
      {showScheduleModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.4)",
          backdropFilter: "blur(4px)",
          zIndex: 3000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 16
        }}>
          <div style={{
            background: "#FFFFFF",
            borderRadius: 20,
            width: "100%",
            maxWidth: 420,
            padding: 24,
            boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
            border: `1px solid rgba(197, 155, 39, 0.2)`
          }}>
            <SecHead title="📹 Create Google Meet Space" />
            <form onSubmit={handleCreateMeetSpace} style={{ marginTop: 12 }}>
              <FInput 
                label="Meeting Title" 
                value={meetTitle} 
                onChange={setMeetTitle} 
                required 
                placeholder="e.g. Morning FOs Standup" 
              />
              <FInput 
                label="Target Division / Team" 
                type="select" 
                value={meetTeam} 
                onChange={setMeetTeam} 
                options={
                  cu.role === "Admin" 
                    ? ["All Teams", "North Bangalore", "South Bangalore"] 
                    : [cu.team]
                } 
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <FInput 
                  label="Date" 
                  type="date" 
                  value={meetDate} 
                  onChange={setMeetDate} 
                  required 
                />
                <FInput 
                  label="Time" 
                  value={meetTime} 
                  onChange={setMeetTime} 
                  required 
                  placeholder="e.g. 09:30 AM" 
                />
              </div>
              <FInput 
                label="Agenda / Notes" 
                type="textarea" 
                value={meetNotes} 
                onChange={setMeetNotes} 
                placeholder="Add meeting agenda, target indicators, or checklists..." 
              />

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
                <Btn variant="ghost" onClick={() => setShowScheduleModal(false)}>Cancel</Btn>
                <Btn disabled={creatingMeet}>
                  {creatingMeet ? "Creating space..." : "💾 Save & Sync Meet"}
                </Btn>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
