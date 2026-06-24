import React, { useState, useEffect, useRef } from "react";
import { User } from "../types";
import { 
  Card, 
  SecHead, 
  Btn, 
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
import { subscribeToChat, sendChatMessage, ChatMessage } from "../firebase";

interface ChatPageProps {
  cu: User;
}

export function ChatPage({ cu }: ChatPageProps) {
  const [activeChannel, setActiveChannel] = useState(
    cu.role === "Admin" ? "North Bangalore" : cu.team
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<ToastInfo | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);

  // Subscribe to the active chat channel in real time
  useEffect(() => {
    const unsub = subscribeToChat(activeChannel, (msgs) => {
      setMessages(msgs);
      // Scroll to bottom
      setTimeout(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    });
    return () => unsub();
  }, [activeChannel]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setSending(true);
    try {
      const now = new Date();
      await sendChatMessage(activeChannel, {
        team: activeChannel,
        senderId: cu.id,
        senderName: cu.name,
        senderRole: cu.role,
        text: inputText.trim(),
        timestamp: now.toISOString()
      });
      setInputText("");
    } catch (err) {
      console.error(err);
      setToast({ message: "Failed to send message.", type: "error" });
    } finally {
      setSending(false);
    }
  };

  const getRoleColor = (role: string) => {
    if (role === "Admin") return RED;
    if (role === "TL") return GOLD;
    return BLUE;
  };

  return (
    <div style={{ height: "calc(100vh - 120px)", display: "flex", flexDirection: "column", gap: 16 }}>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <SecHead title="💬 Real-Time Team Discussions" />
          <p style={{ fontSize: 13, color: GRAY, marginTop: -4 }}>
            Instantly discuss territory tasks, morning targets, or client updates in real time.
          </p>
        </div>
        {cu.role === "Admin" && (
          <div style={{ display: "flex", gap: 8 }}>
            {["North Bangalore", "South Bangalore"].map((ch) => (
              <button
                key={ch}
                onClick={() => setActiveChannel(ch)}
                style={{
                  background: activeChannel === ch ? "rgba(197, 155, 39, 0.12)" : "transparent",
                  border: activeChannel === ch ? `1.5px solid ${GOLD}` : "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: activeChannel === ch ? "bold" : "normal",
                  color: activeChannel === ch ? GOLD : BLACK,
                  cursor: "pointer",
                  outline: "none"
                }}
              >
                🏢 {ch.replace(" Bangalore", "")}
              </button>
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          flex: 1,
          background: "#FFFFFF",
          borderRadius: 20,
          border: "1px solid rgba(197, 155, 39, 0.22)",
          boxShadow: "0 10px 30px rgba(197, 155, 39, 0.05)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden"
        }}
      >
        {/* Channel Info Header */}
        <div
          style={{
            padding: "12px 20px",
            background: "linear-gradient(135deg, #fdfbf7 0%, #f7f2df 100%)",
            borderBottom: "1px solid rgba(197, 155, 39, 0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 18 }}>🏢</span>
            <div>
              <div style={{ fontWeight: 800, color: BLACK, fontSize: 13 }}>#{activeChannel} Channel</div>
              <div style={{ fontSize: 10, color: GRAY }}>Active chat board for the team</div>
            </div>
          </div>
          <Badge text="REAL TIME ACTIVE" color="green" />
        </div>

        {/* Message Board Container */}
        <div
          style={{
            flex: 1,
            padding: 20,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 12,
            background: "#FAF9F6"
          }}
        >
          {messages.length === 0 ? (
            <div style={{ margin: "auto", textAlign: "center", color: GRAY, fontSize: 13 }}>
              👋 This is the start of your team's chat. Send a message to start the conversation!
            </div>
          ) : (
            messages.map((m) => {
              const isMe = m.senderId === cu.id;
              const msgTime = m.timestamp 
                ? new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) 
                : "";

              return (
                <div
                  key={m.id}
                  style={{
                    display: "flex",
                    flexDirection: isMe ? "row-reverse" : "row",
                    alignItems: "flex-start",
                    gap: 10,
                    maxWidth: "75%",
                    marginLeft: isMe ? "auto" : 0,
                    marginRight: isMe ? 0 : "auto"
                  }}
                >
                  <Av name={m.senderName} size={32} />
                  <div>
                    <div style={{ 
                      display: "flex", 
                      alignItems: "center", 
                      gap: 6, 
                      flexDirection: isMe ? "row-reverse" : "row",
                      marginBottom: 2
                    }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: BLACK }}>{m.senderName}</span>
                      <span 
                        style={{ 
                          fontSize: 8, 
                          fontWeight: 800, 
                          color: getRoleColor(m.senderRole), 
                          background: `${getRoleColor(m.senderRole)}11`,
                          padding: "2px 5px",
                          borderRadius: 4,
                          textTransform: "uppercase"
                        }}
                      >
                        {m.senderRole}
                      </span>
                      <span style={{ fontSize: 9, color: GRAY }}>{msgTime}</span>
                    </div>

                    <div
                      style={{
                        background: isMe ? `linear-gradient(135deg, ${GOLD}, ${GOLDL})` : "#FFFFFF",
                        color: isMe ? "#FFFFFF" : BLACK,
                        padding: "10px 14px",
                        borderRadius: isMe ? "14px 2px 14px 14px" : "2px 14px 14px 14px",
                        boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
                        fontSize: 13,
                        lineHeight: 1.5,
                        wordBreak: "break-word",
                        border: isMe ? "none" : "1px solid rgba(197, 155, 39, 0.12)"
                      }}
                    >
                      {m.text}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Message Input Form */}
        <form
          onSubmit={handleSendMessage}
          style={{
            padding: 14,
            background: "#FFFFFF",
            borderTop: "1px solid rgba(197, 155, 39, 0.15)",
            display: "flex",
            gap: 10,
            alignItems: "center"
          }}
        >
          <input
            type="text"
            placeholder={`Message #${activeChannel}...`}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={sending}
            style={{
              flex: 1,
              padding: "12px 16px",
              borderRadius: 12,
              border: "1px solid rgba(197, 155, 39, 0.25)",
              outline: "none",
              fontSize: 13,
              boxSizing: "border-box"
            }}
          />
          <Btn type="submit" disabled={sending || !inputText.trim()}>
            {sending ? "Sending..." : "🕊️ Send"}
          </Btn>
        </form>
      </div>
    </div>
  );
}
