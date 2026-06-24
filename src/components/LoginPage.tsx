import React, { useState } from "react";
import { User } from "../types";
import { FInput, LiveClock, GOLDP, GOLD, GOLDL, BLACK, GRAY } from "./UI";

interface LoginPageProps {
  onLogin: (user: User) => void;
  users: User[];
  companyName: string;
  companyTagline: string;
  companyLogo: string;
}

export function LoginPage({ onLogin, users, companyName, companyTagline, companyLogo }: LoginPageProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = () => {
    if (!username.trim() || !password.trim()) {
      setError("Please enter your username and security password.");
      return;
    }
    setLoading(true);
    setError("");

    setTimeout(() => {
      // Find credentials match
      const match = users.find(
        (u) =>
          u.username.toLowerCase() === username.trim().toLowerCase() &&
          u.password === password
      );

      if (match) {
        onLogin(match);
      } else {
        setError("Invalid security credentials. Please double check and try again.");
        setLoading(false);
      }
    }, 500);
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F8FAFC",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Decorative premium background elements */}
      <div
        style={{
          position: "absolute",
          top: -120,
          left: -120,
          width: 450,
          height: 450,
          background: "rgba(197, 155, 39, 0.04)",
          borderRadius: "50%",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: -100,
          right: -100,
          width: 350,
          height: 350,
          background: "rgba(197, 155, 39, 0.03)",
          borderRadius: "50%",
          pointerEvents: "none",
        }}
      />

      {/* Embedded top-right active clock */}
      <div style={{ position: "absolute", top: 24, right: 24 }}>
        <LiveClock />
      </div>

      <div
        style={{
          background: "#FFFFFF",
          borderRadius: 24,
          border: "1.5px solid rgba(197, 155, 39, 0.25)",
          padding: "44px 38px",
          width: "100%",
          maxWidth: 420,
          boxShadow: `0 15px 45px rgba(197, 155, 39, 0.08)`,
          position: "relative",
          zIndex: 1,
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 76,
              height: 76,
              borderRadius: 22,
              background: companyLogo ? "#FFFFFF" : `linear-gradient(135deg, ${GOLD}, ${GOLDL})`,
              border: companyLogo ? `1px solid rgba(197, 155, 39, 0.15)` : "none",
              marginBottom: 16,
              boxShadow: `0 8px 24px rgba(197, 155, 39, 0.25)`,
              overflow: "hidden",
            }}
          >
            {companyLogo ? (
              <img
                src={companyLogo}
                alt="Logo"
                referrerPolicy="no-referrer"
                style={{ width: "80%", height: "80%", objectFit: "contain" }}
              />
            ) : (
              <span style={{ fontSize: 36 }}>🛒</span>
            )}
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: BLACK, margin: "0 0 6px", letterSpacing: -0.5 }}>
            {companyName}
          </h1>
          <p
            style={{
              fontSize: 10,
              color: GRAY,
              margin: 0,
              fontWeight: 800,
              letterSpacing: 1.5,
              textTransform: "uppercase",
            }}
          >
            {companyTagline}
          </p>
          <div
            style={{
              width: 50,
              height: 3,
              background: `linear-gradient(90deg, ${GOLD}, ${GOLDL})`,
              borderRadius: 4,
              margin: "14px auto 0",
            }}
          />
        </div>

        <div style={{ marginBottom: 18 }}>
          <FInput
            label="Staff Username"
            value={username}
            onChange={setUsername}
            placeholder="Type your username"
            required
          />
        </div>

        <div style={{ marginBottom: 24 }}>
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
            Security Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            placeholder="Enter your security password"
            style={{
              width: "100%",
              border: "1px solid rgba(197, 155, 39, 0.25)",
              borderRadius: 10,
              padding: "11px 13px",
              fontSize: 14,
              boxSizing: "border-box",
              outline: "none",
              background: "#FFFFFF",
              color: BLACK,
              fontFamily: "inherit",
            }}
          />
        </div>

        {error && (
          <div
            style={{
              background: "#FEE2E2",
              border: "1px solid #FCA5A5",
              borderRadius: 10,
              padding: "11px 14px",
              color: "#991B1B",
              fontSize: 12,
              fontWeight: 600,
              marginBottom: 20,
              lineHeight: 1.4,
            }}
          >
            {error}
          </div>
        )}

        <button
          onClick={handleLogin}
          disabled={loading}
          style={{
            width: "100%",
            background: loading ? "rgba(197, 155, 39, 0.4)" : `linear-gradient(135deg, ${GOLD}, ${GOLDL})`,
            color: "#FFFFFF",
            border: "none",
            borderRadius: 12,
            padding: "14px",
            fontWeight: 900,
            fontSize: 15,
            cursor: loading ? "default" : "pointer",
            boxShadow: loading ? "none" : `0 6px 20px rgba(197, 155, 39, 0.2)`,
            letterSpacing: 0.3,
            fontFamily: "inherit",
            transition: "all 0.15s",
          }}
        >
          {loading ? "Verifying Credentials..." : "🔐 Log In securely"}
        </button>


      </div>
    </div>
  );
}
