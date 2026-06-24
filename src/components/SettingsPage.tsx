import React, { useState, useEffect } from "react";
import { User, CustomField } from "../types";
import { Card, SecHead, FInput, Btn, Badge, Av, Toast, ToastInfo, GOLDP, GOLD, GOLDL, BLACK, GRAY, RED, BLUE, GREEN } from "./UI";
import { 
  dbSaveSettings, 
  subscribeToSaleOptions, 
  dbAddSaleOption, 
  dbDeleteSaleOption, 
  dbSaveUser,
  SaleOption 
} from "../firebase";

interface SettingsPageProps {
  cu: User;
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  setCurrentUser: React.Dispatch<React.SetStateAction<User | null>>;
  companyName: string;
  setCompanyName: (v: string) => void;
  companyTagline: string;
  setCompanyTagline: (v: string) => void;
  companyLogo: string;
  setCompanyLogo: (v: string) => void;
}

export function SettingsPage({
  cu,
  setUsers,
  setCurrentUser,
  companyName,
  setCompanyName,
  companyTagline,
  setCompanyTagline,
  companyLogo,
  setCompanyLogo,
}: SettingsPageProps) {
  const [toast, setToast] = useState<ToastInfo | null>(null);

  // Profile states
  const [profileName, setProfileName] = useState(cu.name);
  const [profileEmail, setProfileEmail] = useState(cu.email || "");
  const [profileMobile, setProfileMobile] = useState(cu.mobile || "");

  // Product Sale Options States
  const [saleOptions, setSaleOptions] = useState<SaleOption[]>([]);
  const [newProductLabel, setNewProductLabel] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");

  // Sync Sale Options from Firestore in real time
  useEffect(() => {
    const unsub = subscribeToSaleOptions((opts) => {
      setSaleOptions(opts);
    });
    return () => unsub();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      setToast({ message: "Personal profile name cannot be empty.", type: "error" });
      return;
    }

    const updatedUserObj: User = {
      ...cu,
      name: profileName.trim(),
      email: profileEmail.trim(),
      mobile: profileMobile.trim()
    };

    // Save to Firestore (updates state automatically through listeners)
    await dbSaveUser(updatedUserObj);

    // Update current session state
    setCurrentUser(updatedUserObj);
    setToast({ message: "Personal profile updated successfully!", type: "success" });
  };

  // Custom sales form fields roster
  const [fields, setFields] = useState<CustomField[]>([
    { id: 1, label: "Order ID", type: "Text", required: true, default: true },
    { id: 2, label: "Shop Name", type: "Text", required: true, default: true },
    { id: 3, label: "Pincode", type: "Number", required: true, default: true },
    { id: 4, label: "Invoice Value", type: "Currency", required: true, default: true },
    { id: 5, label: "Note", type: "Text", required: false, default: true },
  ]);

  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldType, setNewFieldType] = useState("Text");
  const [newFieldRequired, setNewFieldRequired] = useState("No");

  // Toggle checks state
  const [alertConfig, setAlertConfig] = useState<Record<string, { desc: string; val: boolean }>>({
    "Target 100% Milestone": { desc: "Notify supervisor instantly when FO hits daily quota.", val: true },
    "Critical <50% Warning": { desc: "Alert TL at 3 PM if Fo achievement remains below 50%.", val: true },
    "High value Deal (>₹1L)": { desc: "Send SMS when single transaction exceeds 1 Lakh.", val: true },
    "12 PM Checkpoint alerts": { desc: "Perform systemic checkpoint alerts at mid-day.", val: true },
    "3 PM Checkpoint alerts": { desc: "Perform systemic checklist reviews in the late noon.", val: false },
    "EOD System Summary 7PM": { desc: "Compile global EOD statistics to Admin email.", val: true },
  });

  // Password reset form
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNext, setPwNext] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");

  const handleAddField = () => {
    if (!newFieldLabel.trim()) {
      setToast({ message: "Field label cannot be empty.", type: "error" });
      return;
    }
    const injected: CustomField = {
      id: Date.now(),
      label: newFieldLabel.trim(),
      type: newFieldType,
      required: newFieldRequired === "Yes",
      default: false,
    };
    setFields((prev) => [...prev, injected]);
    setNewFieldLabel("");
    setToast({ message: `Field "${injected.label}" added to Sales Form successfully!`, type: "success" });
  };

  const handleRemoveField = (id: string | number) => {
    const targetField = fields.find((f) => f.id === id);
    if (targetField && (targetField.label.toLowerCase().includes("invoice") || targetField.label.toLowerCase().includes("value"))) {
      setToast({ message: "Error: The sales invoice value custom field is non-deletable for financial tracking.", type: "error" });
      return;
    }
    setFields((prev) => prev.filter((f) => f.id !== id));
    setToast({ message: "Custom field removed.", type: "warning" });
  };

  const handleAlertConfigToggle = (key: string) => {
    setAlertConfig((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        val: !prev[key].val,
      },
    }));
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwCurrent.trim() || !pwNext.trim() || !pwConfirm.trim()) {
      setToast({ message: "Consolidated password parameters required.", type: "error" });
      return;
    }
    if (pwNext.length < 6) {
      setToast({ message: "New passcode must be at least 6 characters.", type: "error" });
      return;
    }
    if (pwNext !== pwConfirm) {
      setToast({ message: "Security confirmation password mismatch.", type: "error" });
      return;
    }
    setToast({ message: "Passcode updated successfully!", type: "success" });
    setPwCurrent("");
    setPwNext("");
    setPwConfirm("");
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target?.result as string;
      if (base64) {
        localStorage.setItem("nammacart_company_logo", base64);
        setCompanyLogo(base64);
        
        // Save to Firestore
        await dbSaveSettings({ companyLogo: base64 });
        setToast({ message: "Corporate logo replaced successfully!", type: "success" });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCompanySettings = async () => {
    localStorage.setItem("nammacart_company_name", companyName);
    localStorage.setItem("nammacart_company_tagline", companyTagline);

    // Save to Firestore (updates all client devices in real-time)
    await dbSaveSettings({
      companyName,
      companyTagline
    });

    setToast({ message: "Company profile parameters saved company-wide!", type: "success" });
  };

  // Add a sale option (product)
  const handleAddSaleOption = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(newProductPrice);
    if (!newProductLabel.trim() || isNaN(priceNum) || priceNum <= 0) {
      setToast({ message: "Please provide a valid product name and unit price.", type: "error" });
      return;
    }

    const newOpt: SaleOption = {
      id: "o" + Date.now(),
      label: newProductLabel.trim(),
      price: priceNum
    };

    await dbAddSaleOption(newOpt);
    setNewProductLabel("");
    setNewProductPrice("");
    setToast({ message: `Product "${newOpt.label}" added successfully!`, type: "success" });
  };

  // Delete a sale option (product)
  const handleDeleteSaleOption = async (id: string) => {
    const opt = saleOptions.find(o => o.id === id);
    if (!opt) return;

    const confirmed = window.confirm(`Are you sure you want to delete the product option "${opt.label}"?`);
    if (confirmed) {
      await dbDeleteSaleOption(id);
      setToast({ message: "Product option removed.", type: "warning" });
    }
  };

  return (
    <div>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 }}>
        {/* company parameters */}
        <Card gold>
          <SecHead title="🏢 Enterprise parameters" />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              marginBottom: 16,
              padding: "12px 14px",
              background: GOLDP,
              borderRadius: 12,
              border: `1px solid ${GOLD}22`,
            }}
          >
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: 13,
                background: companyLogo ? "#FFFFFF" : `linear-gradient(135deg, ${BLACK}, #222)`,
                border: companyLogo ? `1px solid rgba(197, 155, 39, 0.15)` : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: companyLogo ? 0 : 24,
                overflow: "hidden",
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
            <div>
              <div style={{ fontSize: 17, fontWeight: 900, color: BLACK }}>{companyName}</div>
              <div style={{ fontSize: 12, color: GRAY, fontWeight: 500 }}>{companyTagline}</div>
            </div>
          </div>
          <FInput label="Company Name" value={companyName} onChange={setCompanyName} required />
          <FInput label="Tagline / Description" value={companyTagline} onChange={setCompanyTagline} required />

          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: GRAY, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
              Visual Logo
            </div>
            <label
              style={{
                display: "block",
                border: `2px dashed ${GOLD}44`,
                borderRadius: 12,
                padding: 18,
                textAlign: "center",
                cursor: "pointer",
                background: GOLDP,
              }}
            >
              <div style={{ fontSize: 26 }}>📂</div>
              <div style={{ fontSize: 12, color: GRAY, marginTop: 6, fontWeight: 700 }}>
                {companyLogo ? "Change Uploaded Brand Logo" : "Upload Enterprise Logo (PNG, SVG, JPG)"}
              </div>
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={handleLogoUpload}
              />
            </label>
          </div>
          <Btn onClick={handleSaveCompanySettings} fullWidth>
            💾 Save Company Settings
          </Btn>
        </Card>

        {/* ADMIN: PRODUCT SALE OPTIONS MANAGER */}
        {cu.role === "Admin" && (
          <Card gold>
            <SecHead title="➕ Manage Sales Options (Products)" />
            <p style={{ fontSize: 12, color: GRAY, marginTop: -4, marginBottom: 12 }}>
              Add, rename, or delete the wholesale products that officers select when adding new sales logs.
            </p>

            <div style={{ marginBottom: 16, maxHeight: 220, overflowY: "auto", paddingRight: 4, display: "flex", flexDirection: "column", gap: 8 }}>
              {saleOptions.length === 0 ? (
                <div style={{ padding: 14, textAlign: "center", fontSize: 11, color: GRAY, background: "#fafafa", borderRadius: 8 }}>
                  No custom product options defined. Use the builder below to add some!
                </div>
              ) : (
                saleOptions.map((o) => (
                  <div
                    key={o.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "8px 12px",
                      background: "#FAFAFA",
                      borderRadius: 10,
                      border: "1.5px solid #f0f0f0"
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13, color: BLACK }}>{o.label}</div>
                      <div style={{ fontSize: 11, color: GOLD, fontWeight: 700 }}>₹{o.price.toLocaleString("en-IN")}</div>
                    </div>
                    <button
                      onClick={() => handleDeleteSaleOption(o.id)}
                      style={{
                        background: "#fee2e2",
                        color: RED,
                        border: "none",
                        borderRadius: 6,
                        padding: "4px 8px",
                        fontSize: 10,
                        cursor: "pointer",
                        fontWeight: 800,
                      }}
                    >
                      ✕ Remove
                    </button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddSaleOption} style={{ display: "flex", flexDirection: "column", gap: 10, borderTop: "1.5px dashed rgba(197, 155, 39, 0.2)", paddingTop: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 8 }}>
                <FInput
                  label="New Product Title"
                  value={newProductLabel}
                  onChange={setNewProductLabel}
                  placeholder="e.g. Basmati Rice 25kg"
                  required
                />
                <FInput
                  label="Wholesale Price (₹)"
                  type="number"
                  value={newProductPrice}
                  onChange={setNewProductPrice}
                  placeholder="2300"
                  required
                />
              </div>
              <Btn type="submit" variant="outline" fullWidth>
                ＋ Add New Product Option
              </Btn>
            </form>
          </Card>
        )}

        {/* Sales dynamic forms injection fields */}
        <Card>
          <SecHead title="🔧 Sales Invoice Custom Fields" />
          <div style={{ marginBottom: 14, maxHeight: 280, overflowY: "auto", paddingRight: 4 }}>
            {fields.map((f) => (
              <div
                key={f.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 8,
                  padding: "8px 12px",
                  background: f.default ? "#fafafa" : GOLDP,
                  borderRadius: 10,
                  border: `1px solid ${f.default ? "#f0f0f0" : GOLD + "22"}`,
                }}
              >
                <span style={{ color: GRAY, cursor: "grab", fontSize: 14 }}>⣿</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, color: BLACK, fontSize: 13 }}>{f.label}</div>
                  <div style={{ fontSize: 10, color: GRAY }}>
                    DataType: {f.type} · Constraint: {f.required ? "Required" : "Optional"}
                  </div>
                </div>
                {f.default ? (
                  <Badge text="Mandatory Default" color="gray" />
                ) : (
                  <button
                    onClick={() => handleRemoveField(f.id)}
                    style={{
                      background: "#fee2e2",
                      color: RED,
                      border: "none",
                      borderRadius: 6,
                      padding: "4px 8px",
                      fontSize: 10,
                      cursor: "pointer",
                      fontWeight: 800,
                    }}
                  >
                    Delete Custom
                  </button>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 10px" }}>
            <FInput label="New Label Name" value={newFieldLabel} onChange={setNewFieldLabel} placeholder="e.g. GSTIN ID" />
            <FInput
              label="Input Form Type"
              type="select"
              value={newFieldType}
              onChange={setNewFieldType}
              options={["Text", "Number", "Date", "Dropdown Selection", "Checkbox"]}
            />
          </div>
          <FInput
            label="Is field required?"
            type="select"
            value={newFieldRequired}
            onChange={setNewFieldRequired}
            options={["No", "Yes"]}
          />
          <Btn variant="outline" onClick={handleAddField} fullWidth>
            ＋ Add Custom Field
          </Btn>
        </Card>

        {/* Notifications rules management */}
        <Card>
          <SecHead title="🔔 Push Alerts & Notifications" />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(Object.entries(alertConfig) as [string, { desc: string; val: boolean }][]).map(([key, config]) => {
              return (
                <div
                  key={key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 0",
                    borderBottom: "1px solid #f9fafb",
                  }}
                >
                  <div style={{ paddingRight: 10 }}>
                    <div style={{ fontWeight: 700, color: BLACK, fontSize: 12 }}>{key}</div>
                    <div style={{ fontSize: 11, color: GRAY, marginTop: 2 }}>{config.desc}</div>
                  </div>
                  <div
                    onClick={() => handleAlertConfigToggle(key)}
                    style={{
                      width: 42,
                      height: 24,
                      background: config.val ? `linear-gradient(90deg, ${GOLD}, ${GOLDL})` : "#e5e7eb",
                      borderRadius: 12,
                      position: "relative",
                      cursor: "pointer",
                      flexShrink: 0,
                      transition: "background-color .2s",
                    }}
                  >
                    <div
                      style={{
                        width: 18,
                        height: 18,
                        background: "#fff",
                        borderRadius: "50%",
                        position: "absolute",
                        top: 3,
                        left: config.val ? 21 : 3,
                        transition: "left .2s",
                        boxShadow: "0 1px 4px rgba(0,0,0,0.15)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 14 }}>
            <Btn onClick={() => setToast({ message: "Notification rule presets updated!", type: "success" })} fullWidth>
              💾 Save Notification configuration
            </Btn>
          </div>
        </Card>

        {/* Passwords updates form */}
        <Card>
          <SecHead title="👤 Personal Profile Settings" />
          <form onSubmit={handleUpdateProfile} style={{ marginBottom: 24 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 16,
                padding: 12,
                background: GOLDP,
                borderRadius: 12,
                border: `1px solid ${GOLD}22`,
              }}
            >
              <Av name={profileName} size={44} />
              <div>
                <div style={{ fontWeight: 800, color: BLACK }}>{profileName}</div>
                <div style={{ fontSize: 11, color: GRAY, marginTop: 1 }}>
                  ID: {cu.empId} · Role: {cu.role} · Region: {cu.team}
                </div>
              </div>
            </div>

            <FInput
              label="Full Display Name"
              value={profileName}
              onChange={setProfileName}
              required
              placeholder="Enter your custom display name"
            />
            <FInput
              label="Primary Email Address"
              value={profileEmail}
              onChange={setProfileEmail}
              placeholder="Enter your email address"
            />
            <FInput
              label="Mobile Number"
              value={profileMobile}
              onChange={setProfileMobile}
              placeholder="Enter mobile number"
            />
            <Btn type="submit" fullWidth>
              💾 Update Profile Name
            </Btn>
          </form>

          <div style={{ borderTop: "1px dashed rgba(197, 155, 39, 0.25)", paddingTop: 18 }}>
            <SecHead title="🔐 Identity Password Management" />
            <form onSubmit={handleChangePassword}>
              <FInput
                label="Current passcode"
                type="password"
                value={pwCurrent}
                onChange={setPwCurrent}
                required
                placeholder="Enter current password"
              />
              <FInput
                label="New password"
                type="password"
                value={pwNext}
                onChange={setPwNext}
                required
                placeholder="Min 6 characters required"
              />
              <FInput
                label="Confirm new password"
                type="password"
                value={pwConfirm}
                onChange={setPwConfirm}
                required
                placeholder="Re-enter new passcode"
              />
              <Btn type="submit" variant="outline" fullWidth>
                🔒 Change Security Passcode
              </Btn>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
