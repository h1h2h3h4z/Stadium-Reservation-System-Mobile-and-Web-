import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAddDiscountMutation } from "./stadiumApi";
import { useToast } from "@/Toast/ToastProvider";

// ─── tokens ───────────────────────────────────────────────────────────────────
const C = {
  page:    "#07080a",
  surface: "#0d0e12",
  raised:  "#111318",
  card:    "#12141a",
  border:  "#1a1d26",
  bordFoc: "#3b82f6",
  text:    "#f1f5f9",
  textSec: "#64748b",
  textTert:"#2d3245",
  blue:    "#3b82f6", blueDim: "rgba(59,130,246,0.10)",  blueBord: "rgba(59,130,246,0.22)",
  green:   "#22c55e", greenDim:"rgba(34,197,94,0.10)",   greenBord:"rgba(34,197,94,0.22)",
  amber:   "#f59e0b", amberDim:"rgba(245,158,11,0.10)",  amberBord:"rgba(245,158,11,0.22)",
  red:     "#ef4444", redDim:  "rgba(239,68,68,0.10)",   redBord:  "rgba(239,68,68,0.22)",
  purple:  "#a78bfa", purpleDim:"rgba(167,139,250,0.10)",purpleBord:"rgba(167,139,250,0.22)",
};

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

// ─── Field wrapper ────────────────────────────────────────────────────────────
function Field({ label, required, hint, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <label style={{ fontSize: 11, fontWeight: 700, color: C.textSec, textTransform: "uppercase", letterSpacing: "0.08em" }}>
          {label}{required && <span style={{ color: C.red, marginLeft: 3 }}>*</span>}
        </label>
        {hint && <span style={{ fontSize: 10, color: C.textTert }}>{hint}</span>}
      </div>
      {children}
    </div>
  );
}

// ─── StyledInput ──────────────────────────────────────────────────────────────
function StyledInput({ label, required, hint, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <Field label={label} required={required} hint={hint}>
      <input
        {...props}
        onFocus={e => { setFocus(true); props.onFocus?.(e); }}
        onBlur ={e => { setFocus(false); props.onBlur?.(e);  }}
        style={{
          background: C.raised,
          border: `1px solid ${focus ? C.blue : C.border}`,
          borderRadius: 9,
          padding: "10px 13px",
          fontSize: 13,
          color: C.text,
          outline: "none",
          width: "100%",
          boxSizing: "border-box",
          transition: "border-color .15s",
          fontFamily: "inherit",
          ...(props.style || {}),
        }}
      />
    </Field>
  );
}

// ─── StyledSelect ─────────────────────────────────────────────────────────────
function StyledSelect({ label, required, hint, children, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <Field label={label} required={required} hint={hint}>
      <select
        {...props}
        onFocus={e => { setFocus(true); props.onFocus?.(e); }}
        onBlur ={e => { setFocus(false); props.onBlur?.(e);  }}
        style={{
          background: C.raised,
          border: `1px solid ${focus ? C.blue : C.border}`,
          borderRadius: 9,
          padding: "10px 13px",
          fontSize: 13,
          color: C.text,
          outline: "none",
          width: "100%",
          boxSizing: "border-box",
          cursor: "pointer",
          transition: "border-color .15s",
          fontFamily: "inherit",
          appearance: "none",
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' fill='none' stroke='%2364748b' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E")`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 12px center",
          paddingRight: 36,
        }}
      >
        {children}
      </select>
    </Field>
  );
}

// ─── Discount Preview Card ────────────────────────────────────────────────────
function PreviewCard({ formData }) {
  const pct = Math.min(100, Math.max(0, Number(formData.discountPercent) || 0));
  const circumference = 2 * Math.PI * 34;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden", position: "sticky", top: 20 }}>
      {/* accent strip */}
      <div style={{ height: 3, background: `linear-gradient(90deg,transparent,${C.amber},transparent)` }} />

      <div style={{ padding: "18px" }}>
        <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, marginBottom: 14 }}>Live Preview</div>

        {/* donut */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <div style={{ position: "relative", width: 100, height: 100 }}>
            <svg width="100" height="100" viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="34" fill="none" stroke={C.border} strokeWidth="7" />
              <circle cx="40" cy="40" r="34" fill="none" stroke={pct > 0 ? C.amber : C.border} strokeWidth="7"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                transform="rotate(-90 40 40)"
                style={{ transition: "stroke-dashoffset .4s ease, stroke .3s" }}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: 22, fontWeight: 800, color: pct > 0 ? C.amber : C.textTert, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{pct}%</span>
              <span style={{ fontSize: 9, color: C.textTert, marginTop: 2 }}>off</span>
            </div>
          </div>
        </div>

        {/* name */}
        <div style={{ textAlign: "center", marginBottom: 14 }}>
          <div style={{ fontSize: 14, fontWeight: 800, color: formData.name ? C.text : C.textTert, marginBottom: 3 }}>
            {formData.name || "Discount name…"}
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 4, background: formData.isActive ? C.greenDim : C.grayDim ?? "rgba(100,116,139,0.1)", border: `1px solid ${formData.isActive ? C.greenBord : "rgba(100,116,139,0.2)"}`, borderRadius: 5, padding: "3px 8px" }}>
            <span style={{ width: 5, height: 5, borderRadius: "50%", background: formData.isActive ? C.green : C.textTert, display: "inline-block" }} />
            <span style={{ fontSize: 10, fontWeight: 700, color: formData.isActive ? C.green : C.textTert }}>{formData.isActive ? "Active" : "Inactive"}</span>
          </div>
        </div>

        <div style={{ height: 1, background: C.border, margin: "0 0 12px" }} />

        {/* details */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {[
            {
              icon: <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>,
              label: "Day",
              value: formData.dayOfWeek,
              color: C.blue,
            },
            {
              icon: <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>,
              label: "Window",
              value: formData.startTime && formData.endTime ? `${formData.startTime} – ${formData.endTime}` : "—",
              color: C.purple,
            },
            {
              icon: <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a2 2 0 012-2h2z"/></svg>,
              label: "Discount",
              value: `${pct}% off`,
              color: C.amber,
            },
          ].map(r => (
            <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 8, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px" }}>
              <span style={{ color: r.color, flexShrink: 0 }}>{r.icon}</span>
              <span style={{ fontSize: 10, color: C.textTert, flex: 1 }}>{r.label}</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: r.color }}>{r.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function AddDiscount() {
  const location = useLocation();
  const { stadiumId } = location.state || {};
  const [addDiscount]  = useAddDiscountMutation();
  const toast          = useToast();
  const navigate       = useNavigate();

  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name:            "",
    dayOfWeek:       "Monday",
    startTime:       "09:00",
    endTime:         "12:00",
    discountPercent: 10,
    isActive:        true,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await addDiscount({ data: { stadiumId, ...formData }, stadiumId }).unwrap();
      toast.success("Discount added successfully", "success", 3000);
      navigate("/dashboard/stadium");
    } catch (err) {
      toast.error("Failed", err?.data?.message ?? "Could not add discount", 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "13px 24px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 20 }}>
        <button
          onClick={() => navigate(-1)}
          style={{ width: 30, height: 30, borderRadius: 8, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.textSec, flexShrink: 0 }}
        >
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
        </button>

        <div style={{ width: 30, height: 30, borderRadius: 8, background: C.amberDim, border: `1px solid ${C.amberBord}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="14" height="14" fill="none" stroke={C.amber} strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a2 2 0 012-2h2z"/>
          </svg>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, lineHeight: 1.1 }}>Add Discount</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>
            {stadiumId ? `Stadium #${stadiumId}` : "Create a new time-based discount"}
          </div>
        </div>
      </div>

      {/* ── body ── */}
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 22px", display: "grid", gridTemplateColumns: "1fr 280px", gap: 20, alignItems: "start" }}>

        {/* ── form ── */}
        <form onSubmit={handleSubmit}>
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
            {/* header */}
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}` }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.text }}>Discount Details</div>
              <div style={{ fontSize: 11, color: C.textTert, marginTop: 2 }}>Set the name, timing, and percentage for this discount</div>
            </div>

            <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 18 }}>

              {/* name */}
              <StyledInput
                label="Discount Name"
                required
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Morning Special, Weekend Deal…"
              />

              {/* day */}
              <StyledSelect label="Day of Week" required name="dayOfWeek" value={formData.dayOfWeek} onChange={handleChange}>
                {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
              </StyledSelect>

              {/* time range */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: C.textSec, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>
                  Time Window <span style={{ color: C.red }}>*</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {[
                    { label: "Start Time", name: "startTime", value: formData.startTime },
                    { label: "End Time",   name: "endTime",   value: formData.endTime   },
                  ].map(f => {
                    const [foc, setFoc] = useState(false);
                    return (
                      <div key={f.name} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                        <label style={{ fontSize: 10, fontWeight: 600, color: C.textTert }}>{f.label}</label>
                        <input
                          type="time"
                          name={f.name}
                          value={f.value}
                          onChange={handleChange}
                          onFocus={() => setFoc(true)}
                          onBlur={() => setFoc(false)}
                          required
                          style={{ background: C.raised, border: `1px solid ${foc ? C.blue : C.border}`, borderRadius: 9, padding: "10px 13px", fontSize: 13, color: C.text, outline: "none", boxSizing: "border-box", transition: "border-color .15s", fontFamily: "inherit", colorScheme: "dark" }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* discount % with visual slider */}
              <div>
                <Field label="Discount Percentage" required hint={`${formData.discountPercent}% off`}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <input
                      type="range"
                      name="discountPercent"
                      min="1"
                      max="100"
                      value={formData.discountPercent}
                      onChange={handleChange}
                      style={{ width: "100%", accentColor: C.amber, cursor: "pointer" }}
                    />
                    <div style={{ display: "flex", gap: 8 }}>
                      {[10, 20, 25, 30, 50].map(v => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setFormData(p => ({ ...p, discountPercent: v }))}
                          style={{ flex: 1, padding: "5px 0", borderRadius: 7, fontSize: 11, fontWeight: 700, border: `1px solid ${Number(formData.discountPercent) === v ? C.amberBord : C.border}`, background: Number(formData.discountPercent) === v ? C.amberDim : C.raised, color: Number(formData.discountPercent) === v ? C.amber : C.textTert, cursor: "pointer", transition: "all .15s" }}
                        >
                          {v}%
                        </button>
                      ))}
                    </div>
                    {/* manual number input */}
                    <input
                      type="number"
                      name="discountPercent"
                      min="1"
                      max="100"
                      value={formData.discountPercent}
                      onChange={handleChange}
                      required
                      style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 9, padding: "9px 13px", fontSize: 13, color: C.text, outline: "none", boxSizing: "border-box", fontFamily: "inherit", width: 100 }}
                    />
                  </div>
                </Field>
              </div>

              {/* active toggle */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>Active</div>
                  <div style={{ fontSize: 11, color: C.textTert, marginTop: 2 }}>Discount will apply immediately when active</div>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData(p => ({ ...p, isActive: !p.isActive }))}
                  style={{
                    width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer", flexShrink: 0,
                    background: formData.isActive ? C.green : C.border,
                    position: "relative", transition: "background .2s",
                  }}
                >
                  <span style={{
                    position: "absolute", top: 3, left: formData.isActive ? 23 : 3, width: 18, height: 18,
                    borderRadius: "50%", background: "#fff", transition: "left .2s",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                  }} />
                </button>
              </div>

            </div>

            {/* footer */}
            <div style={{ padding: "14px 20px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 10 }}>
              <button
                type="button"
                onClick={() => navigate(-1)}
                style={{ flex: 1, padding: "10px", borderRadius: 9, background: C.raised, border: `1px solid ${C.border}`, color: C.textSec, fontSize: 13, fontWeight: 600, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                style={{
                  flex: 2, padding: "10px", borderRadius: 9,
                  background: saving ? C.raised : C.amberDim,
                  border: `1px solid ${saving ? C.border : C.amberBord}`,
                  color: saving ? C.textSec : C.amber,
                  fontSize: 13, fontWeight: 700, cursor: saving ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                  transition: "all .15s",
                }}
              >
                {saving ? (
                  <>
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                    </svg>
                    Creating…
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/>
                    </svg>
                    Create Discount
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* ── live preview ── */}
        <PreviewCard formData={formData} />
      </div>
    </div>
  );
}

export default AddDiscount;