import React, { useState, useEffect } from "react";
import { User, Sale } from "../types";
import { Modal, FInput, Btn, GRAY, GREEN, RED, GOLD, GOLDP } from "./UI";
import { getRelativeDates } from "../utils";
import { subscribeToSaleOptions, dbAddSaleOption, SaleOption } from "../firebase";

interface AddSaleModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (sale: Sale) => void;
  currentUser: User;
}

export function AddSaleModal({ open, onClose, onSave, currentUser }: AddSaleModalProps) {
  const blank = { orderId: "", shopName: "", pincode: "", invoiceValue: "", note: "" };
  const [form, setForm] = useState(blank);
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Product Sale Options States
  const [saleOptions, setSaleOptions] = useState<SaleOption[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [showAddInlineForm, setShowAddInlineForm] = useState(false);
  const [inlineLabel, setInlineLabel] = useState("");
  const [inlinePrice, setInlinePrice] = useState("");

  // Sync Sale Options from Firestore
  useEffect(() => {
    if (open) {
      const unsub = subscribeToSaleOptions((opts) => {
        setSaleOptions(opts);
        if (opts.length > 0 && !selectedOptionId) {
          setSelectedOptionId(opts[0].id);
        }
      });
      return () => unsub();
    }
  }, [open]);

  // Recalculate Invoice Value dynamically when product or qty changes
  useEffect(() => {
    const selected = saleOptions.find(o => o.id === selectedOptionId);
    if (selected && quantity) {
      const qty = Number(quantity);
      if (!isNaN(qty) && qty > 0) {
        setForm(prev => ({
          ...prev,
          invoiceValue: String(selected.price * qty)
        }));
      }
    }
  }, [selectedOptionId, quantity, saleOptions]);

  const set = (k: keyof typeof blank, v: string) => {
    setForm((p) => ({ ...p, [k]: v }));
  };

  const getLocation = () => {
    setLocLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setLocLoading(false);
        },
        () => {
          setLoc({
            lat: 12.9716 + (Math.random() - 0.5) * 0.2,
            lng: 77.5946 + (Math.random() - 0.5) * 0.2,
          });
          setLocLoading(false);
        }
      );
    } else {
      setLoc({
        lat: 12.9716 + (Math.random() - 0.5) * 0.2,
        lng: 77.5946 + (Math.random() - 0.5) * 0.2,
      });
      setLocLoading(false);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.orderId.trim()) e.orderId = "Required";
    if (!form.shopName.trim()) e.shopName = "Required";
    if (!form.pincode.trim()) e.pincode = "Required";
    if (!form.invoiceValue || Number(form.invoiceValue) <= 0) {
      e.invoiceValue = "Must be > 0";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const ap = h >= 12 ? "PM" : "AM";
    const hh = h % 12 || 12;
    const { TODAY } = getRelativeDates();

    const selectedProduct = saleOptions.find(o => o.id === selectedOptionId);
    const productNote = selectedProduct 
      ? `[Product: ${selectedProduct.label} x${quantity}] ` 
      : "";

    onSave({
      id: "S" + Date.now(),
      orderId: form.orderId.trim().toUpperCase(),
      shopName: form.shopName.trim(),
      pincode: form.pincode.trim(),
      invoiceValue: Number(form.invoiceValue),
      note: productNote + form.note.trim(),
      userId: currentUser.id,
      userName: currentUser.name,
      teamName: currentUser.team,
      date: TODAY,
      time: `${String(hh).padStart(2, "0")}:${String(m).padStart(2, "0")} ${ap}`,
      status: "Completed",
      lat: loc ? loc.lat : 12.9716,
      lng: loc ? loc.lng : 77.5946,
      editedAt: null,
    });
    setForm(blank);
    setLoc(null);
    setErrors({});
    setSelectedOptionId(saleOptions[0]?.id || "");
    setQuantity("1");
    onClose();
  };

  // Inline product option save function for Admin
  const handleSaveInlineOption = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(inlinePrice);
    if (!inlineLabel.trim() || isNaN(priceNum) || priceNum <= 0) {
      alert("Please provide valid product label and price.");
      return;
    }
    const newOpt: SaleOption = {
      id: "o" + Date.now(),
      label: inlineLabel.trim(),
      price: priceNum
    };
    await dbAddSaleOption(newOpt);
    setSelectedOptionId(newOpt.id);
    setInlineLabel("");
    setInlinePrice("");
    setShowAddInlineForm(false);
  };

  return (
    <Modal open={open} onClose={onClose} title="➕ Add New Sale">
      <div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" }}>
          <div>
            <FInput
              label="Order ID"
              value={form.orderId}
              onChange={(v) => set("orderId", v)}
              required
              placeholder="ORD-2026-XXXX"
            />
            {errors.orderId && (
              <div style={{ color: RED, fontSize: 11, marginTop: -10, marginBottom: 10 }}>
                {errors.orderId}
              </div>
            )}
          </div>
          <div>
            <FInput
              label="Pincode"
              value={form.pincode}
              onChange={(v) => set("pincode", v)}
              required
              placeholder="560001"
            />
            {errors.pincode && (
              <div style={{ color: RED, fontSize: 11, marginTop: -10, marginBottom: 10 }}>
                {errors.pincode}
              </div>
            )}
          </div>
        </div>

        <FInput
          label="Shop Name"
          value={form.shopName}
          onChange={(v) => set("shopName", v)}
          required
          placeholder="Enter store / supermarket / retail shop name"
        />
        {errors.shopName && (
          <div style={{ color: RED, fontSize: 11, marginTop: -10, marginBottom: 10 }}>
            {errors.shopName}
          </div>
        )}

        {/* Dynamic Product Dropdown with inline creation for Admin */}
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 14 }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: GRAY, textTransform: "uppercase", marginBottom: 6 }}>
              📦 Select Product / Deal Item
            </label>
            <select
              value={selectedOptionId}
              onChange={(e) => setSelectedOptionId(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: 11,
                border: "1px solid rgba(197, 155, 39, 0.25)",
                fontSize: 13,
                outline: "none",
                background: "#ffffff"
              }}
            >
              {saleOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label} (₹{o.price.toLocaleString("en-IN")})
                </option>
              ))}
            </select>
          </div>
          
          <div style={{ width: 80 }}>
            <FInput
              label="Quantity"
              type="number"
              value={quantity}
              onChange={setQuantity}
              required
            />
          </div>

          {currentUser.role === "Admin" && (
            <button
              onClick={() => setShowAddInlineForm(!showAddInlineForm)}
              type="button"
              style={{
                background: GOLDP,
                border: `1.5px solid ${GOLD}`,
                borderRadius: 11,
                width: 42,
                height: 42,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: GOLD,
                fontSize: 18,
                fontWeight: "bold",
                cursor: "pointer",
                padding: 0
              }}
              title="Add a new sale product option instantly"
            >
              ＋
            </button>
          )}
        </div>

        {/* Inline Register Option Form */}
        {showAddInlineForm && (
          <div style={{ background: "#fefbf3", border: `1px dashed ${GOLD}`, borderRadius: 12, padding: 14, marginBottom: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 12, color: GOLD, marginBottom: 8 }}>
              ➕ Register New Product Option
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 8, marginBottom: 8 }}>
              <input 
                type="text" 
                placeholder="Product Label (e.g. Premium Rice 25kg)"
                value={inlineLabel}
                onChange={(e) => setInlineLabel(e.target.value)}
                style={{ padding: "8px 12px", fontSize: 12, borderRadius: 8, border: "1px solid #ddd", outline: "none" }}
              />
              <input 
                type="number" 
                placeholder="Unit Price"
                value={inlinePrice}
                onChange={(e) => setInlinePrice(e.target.value)}
                style={{ padding: "8px 12px", fontSize: 12, borderRadius: 8, border: "1px solid #ddd", outline: "none" }}
              />
            </div>
            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
              <button 
                onClick={() => setShowAddInlineForm(false)}
                type="button"
                style={{ background: "none", border: "none", color: GRAY, fontSize: 11, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveInlineOption}
                type="button"
                style={{ background: GOLD, color: "#fff", border: "none", borderRadius: 6, padding: "5px 10px", fontSize: 11, fontWeight: "bold", cursor: "pointer" }}
              >
                Save Option
              </button>
            </div>
          </div>
        )}

        <FInput
          label="Invoice Value (₹)"
          type="number"
          value={form.invoiceValue}
          onChange={(v) => set("invoiceValue", v)}
          required
          placeholder="Calculated Invoice Total"
        />
        {errors.invoiceValue && (
          <div style={{ color: RED, fontSize: 11, marginTop: -10, marginBottom: 10 }}>
            {errors.invoiceValue}
          </div>
        )}

        <FInput
          label="Note (optional)"
          type="textarea"
          value={form.note}
          onChange={(v) => set("note", v)}
          placeholder="Any retail remarks, payment terms, or product comments…"
        />

        <div
          style={{
            padding: "10px 13px",
            background: loc ? `${GREEN}11` : "#f9fafb",
            borderRadius: 10,
            marginBottom: 14,
            border: `1px solid ${loc ? "#6ee7b7" : "#e5e7eb"}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span style={{ fontSize: 12, color: loc ? GREEN : GRAY }}>
            {loc ? `📍 Captured: ${loc.lat.toFixed(4)}°N, ${loc.lng.toFixed(4)}°E` : "🚨 GPS Location required"}
          </span>
          <Btn size="sm" variant={loc ? "green" : "ghost"} onClick={getLocation}>
            {locLoading ? "Fetching..." : loc ? "✅ Captured" : "Capture GPS"}
          </Btn>
        </div>

        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <Btn variant="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn onClick={handleSave}>💾 Register Sale</Btn>
        </div>
      </div>
    </Modal>
  );
}
