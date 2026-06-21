import React, { useState, useMemo, useRef } from "react";
import { useGetSuperAdminStadiumsQuery } from "../stadium/stadiumApi";
import { useNavigate } from "react-router-dom";

// ─── tokens ───────────────────────────────────────────────────────────────────
const C = {
  page:    "#07080a",
  surface: "#0d0e12",
  raised:  "#111318",
  card:    "#12141a",
  border:  "#1a1d26",
  bordHov: "#252836",
  text:    "#f1f5f9",
  textSec: "#64748b",
  textTert:"#2d3245",
  blue:    "#3b82f6", blueDim:"rgba(59,130,246,0.10)",  blueBord:"rgba(59,130,246,0.22)",
  green:   "#22c55e", greenDim:"rgba(34,197,94,0.10)",  greenBord:"rgba(34,197,94,0.22)",
  amber:   "#f59e0b", amberDim:"rgba(245,158,11,0.10)", amberBord:"rgba(245,158,11,0.22)",
  red:     "#ef4444", redDim:  "rgba(239,68,68,0.10)",  redBord:  "rgba(239,68,68,0.22)",
  purple:  "#a78bfa", purpleDim:"rgba(167,139,250,0.10)",purpleBord:"rgba(167,139,250,0.22)",
  cyan:    "#22d3ee", cyanDim: "rgba(34,211,238,0.10)", cyanBord: "rgba(34,211,238,0.22)",
};

// ─── helpers ──────────────────────────────────────────────────────────────────
const fmtTime = (t = "") => t.slice(0, 5);
const stars = (r) => Math.round(parseFloat(r ?? 0));

function Sk({ h = 16, w = "100%", br = 6 }) {
  return <div style={{ height: h, width: w, background: C.raised, borderRadius: br, animation: "pulse 1.5s infinite" }} />;
}

// ─── StarRating ───────────────────────────────────────────────────────────────
function StarRating({ value, onChange, size = 18 }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          type="button"
          onClick={() => onChange?.(i)}
          onMouseEnter={() => onChange && setHover(i)}
          onMouseLeave={() => onChange && setHover(0)}
          style={{ background: "none", border: "none", cursor: onChange ? "pointer" : "default", padding: 0, color: i <= (hover || value) ? C.amber : C.textTert, fontSize: size }}
        >
          ★
        </button>
      ))}
    </div>
  );
}

// ─── input helpers ────────────────────────────────────────────────────────────
function Field({ label, children, required }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 11, fontWeight: 700, color: C.textSec, textTransform: "uppercase", letterSpacing: "0.08em" }}>
        {label}{required && <span style={{ color: C.red, marginLeft: 2 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const inputStyle = (focus) => ({
  background: C.raised,
  border: `1px solid ${focus ? C.blue : C.border}`,
  borderRadius: 8,
  padding: "8px 12px",
  fontSize: 13,
  color: C.text,
  outline: "none",
  transition: "border-color .15s",
  width: "100%",
  boxSizing: "border-box",
});

function Input({ label, required, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <Field label={label} required={required}>
      <input {...props} onFocus={e => { setFocus(true); props.onFocus?.(e); }} onBlur={e => { setFocus(false); props.onBlur?.(e); }} style={{ ...inputStyle(focus), ...(props.style || {}) }} />
    </Field>
  );
}

function Textarea({ label, required, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <Field label={label} required={required}>
      <textarea {...props} onFocus={e => { setFocus(true); props.onFocus?.(e); }} onBlur={e => { setFocus(false); props.onBlur?.(e); }} style={{ ...inputStyle(focus), resize: "vertical", minHeight: 80, fontFamily: "inherit", ...(props.style || {}) }} />
    </Field>
  );
}

// ─── Availability editor ──────────────────────────────────────────────────────
const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

function AvailabilityEditor({ value = [], onChange }) {
  const addDay = () => {
    const used = value.map(v => v.day);
    const next = DAYS.find(d => !used.includes(d));
    if (!next) return;
    onChange([...value, { day: next, openTime: "09:00:00", closeTime: "22:00:00" }]);
  };
  const removeDay = (i) => onChange(value.filter((_, idx) => idx !== i));
  const update = (i, field, val) => onChange(value.map((v, idx) => idx === i ? { ...v, [field]: val } : v));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {value.map((av, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: "140px 1fr 1fr 30px", gap: 6, alignItems: "center", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px" }}>
          <select value={av.day} onChange={e => update(i, "day", e.target.value)}
            style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, padding: "5px 8px", fontSize: 12, color: C.text, outline: "none" }}>
            {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <input type="time" value={av.openTime?.slice(0,5)} onChange={e => update(i, "openTime", e.target.value + ":00")}
            style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, padding: "5px 8px", fontSize: 12, color: C.text, outline: "none" }} />
          <input type="time" value={av.closeTime?.slice(0,5)} onChange={e => update(i, "closeTime", e.target.value + ":00")}
            style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, padding: "5px 8px", fontSize: 12, color: C.text, outline: "none" }} />
          <button type="button" onClick={() => removeDay(i)}
            style={{ width: 26, height: 26, borderRadius: 6, background: C.redDim, border: `1px solid ${C.redBord}`, color: C.red, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      ))}
      <button type="button" onClick={addDay}
        style={{ display: "flex", alignItems: "center", gap: 5, background: C.blueDim, border: `1px solid ${C.blueBord}`, borderRadius: 8, padding: "7px 12px", fontSize: 12, fontWeight: 600, color: C.blue, cursor: "pointer" }}>
        <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
        Add day
      </button>
    </div>
  );
}

// ─── StadiumModal (Add / Edit) ────────────────────────────────────────────────
const EMPTY_FORM = { name: "", location: "", price_per_hour: "", description: "", capacity: "", latitude: "", longitude: "", is_active: true, availability: [], rating: 3 };

function StadiumModal({ mode, stadium, onClose, onSave }) {
  const [form, setForm] = useState(() => mode === "edit" && stadium ? {
    name:          stadium.name ?? "",
    location:      stadium.location ?? "",
    price_per_hour:stadium.price_per_hour ?? "",
    description:   stadium.description ?? "",
    capacity:      stadium.capacity ?? "",
    latitude:      stadium.latitude ?? "",
    longitude:     stadium.longitude ?? "",
    is_active:     stadium.is_active ?? true,
    availability:  stadium.availability ?? [],
    rating:        parseFloat(stadium.rating ?? 3),
  } : { ...EMPTY_FORM });

  const [saving, setSaving] = useState(false);
  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await onSave(form, stadium?.id); onClose(); }
    catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.82)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 640, maxHeight: "92vh", overflowY: "auto", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif" }}>

        {/* header */}
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10, position: "sticky", top: 0, background: C.surface, zIndex: 5 }}>
          <div style={{ width: 34, height: 34, borderRadius: 9, background: mode === "edit" ? C.amberDim : C.blueDim, border: `1px solid ${mode === "edit" ? C.amberBord : C.blueBord}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {mode === "edit"
              ? <svg width="15" height="15" fill="none" stroke={C.amber} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              : <svg width="15" height="15" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            }
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: C.text }}>{mode === "edit" ? `Edit ${stadium?.name}` : "Add New Stadium"}</div>
            <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>{mode === "edit" ? `ID #${stadium?.id}` : "Fill in all required fields"}</div>
          </div>
          <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: 7, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.textSec }}>
            <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 16 }}>

            {/* basic info */}
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, display: "flex", alignItems: "center", gap: 8 }}>
              Basic Info <div style={{ flex: 1, height: 1, background: C.border }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Input label="Stadium Name" required value={form.name} onChange={e => set("name", e.target.value)} placeholder="e.g. City Arena" />
              <Input label="Location" required value={form.location} onChange={e => set("location", e.target.value)} placeholder="e.g. Beirut, Lebanon" />
              <Input label="Price per Hour ($)" required type="number" min="0" step="0.01" value={form.price_per_hour} onChange={e => set("price_per_hour", e.target.value)} placeholder="10.00" />
              <Input label="Capacity (players)" required type="number" min="1" value={form.capacity} onChange={e => set("capacity", e.target.value)} placeholder="12" />
            </div>
            <Textarea label="Description" value={form.description} onChange={e => set("description", e.target.value)} placeholder="Describe your stadium…" />

            {/* coordinates */}
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, display: "flex", alignItems: "center", gap: 8 }}>
              Location Coordinates <div style={{ flex: 1, height: 1, background: C.border }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Input label="Latitude" type="number" step="any" value={form.latitude} onChange={e => set("latitude", e.target.value)} placeholder="33.797…" />
              <Input label="Longitude" type="number" step="any" value={form.longitude} onChange={e => set("longitude", e.target.value)} placeholder="35.567…" />
            </div>

            {/* rating & status */}
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, display: "flex", alignItems: "center", gap: 8 }}>
              Settings <div style={{ flex: 1, height: 1, background: C.border }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <Field label="Rating">
                <div style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 12px" }}>
                  <StarRating value={form.rating} onChange={v => set("rating", v)} />
                </div>
              </Field>
              <Field label="Status">
                <button type="button" onClick={() => set("is_active", !form.is_active)}
                  style={{ display: "flex", alignItems: "center", gap: 8, background: form.is_active ? C.greenDim : C.raised, border: `1px solid ${form.is_active ? C.greenBord : C.border}`, borderRadius: 8, padding: "8px 12px", cursor: "pointer", color: form.is_active ? C.green : C.textSec, fontSize: 12, fontWeight: 700 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: form.is_active ? C.green : C.textTert, display: "inline-block" }} />
                  {form.is_active ? "Active" : "Inactive"}
                </button>
              </Field>
            </div>

            {/* availability */}
            <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, display: "flex", alignItems: "center", gap: 8 }}>
              Availability <div style={{ flex: 1, height: 1, background: C.border }} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "140px 1fr 1fr 30px", gap: 6, padding: "0 2px" }}>
              {["Day", "Open time", "Close time", ""].map((h, i) => (
                <div key={i} style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: C.textTert }}>{h}</div>
              ))}
            </div>
            <AvailabilityEditor value={form.availability} onChange={v => set("availability", v)} />

          </div>

          {/* footer */}
          <div style={{ padding: "14px 20px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 8, position: "sticky", bottom: 0, background: C.surface }}>
            <button type="button" onClick={onClose}
              style={{ flex: 1, padding: "10px", borderRadius: 9, background: C.raised, border: `1px solid ${C.border}`, color: C.textSec, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              Cancel
            </button>
            <button type="submit" disabled={saving}
              style={{ flex: 2, padding: "10px", borderRadius: 9, background: mode === "edit" ? C.amberDim : C.blueDim, border: `1px solid ${mode === "edit" ? C.amberBord : C.blueBord}`, color: mode === "edit" ? C.amber : C.blue, fontSize: 13, fontWeight: 700, cursor: saving ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, opacity: saving ? 0.7 : 1 }}>
              {saving
                ? <><svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>Saving…</>
                : mode === "edit" ? "Save Changes" : "Create Stadium"
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Stadium Card ─────────────────────────────────────────────────────────────
function StadiumCard({ s, onEdit }) {
  const [hov, setHov] = useState(false);
  const img = s.images?.[0];
  const rating = parseFloat(s.rating ?? 0);
  const revenue = parseFloat(s.revenue ?? 0);
  const navigate = useNavigate()
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ background: C.surface, border: `1px solid ${hov ? C.bordHov : C.border}`, borderRadius: 14, overflow: "hidden", transition: "all .18s", transform: hov ? "translateY(-2px)" : "none", boxShadow: hov ? "0 8px 32px rgba(0,0,0,0.4)" : "none", display: "flex", flexDirection: "column" }}
    >
      {/* image */}
      <div style={{ height: 160, background: C.raised, position: "relative", overflow: "hidden" }}>
        {img
          ? <img src={`http://localhost:3000/${img}`} alt={s.name} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .3s", transform: hov ? "scale(1.04)" : "scale(1)" }} />
          : (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="36" height="36" fill="none" stroke={C.textTert} strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
          )
        }
        {/* gradient overlay */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top,rgba(7,8,10,0.7) 0%,transparent 60%)" }} />
        {/* active badge */}
        <div style={{ position: "absolute", top: 10, right: 10, display: "flex", alignItems: "center", gap: 4, background: s.is_active ? C.greenDim : C.grayDim, border: `1px solid ${s.is_active ? C.greenBord : C.grayBord}`, borderRadius: 5, padding: "3px 8px", backdropFilter: "blur(6px)" }}>
          <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.is_active ? C.green : C.gray, display: "inline-block" }} />
          <span style={{ fontSize: 10, fontWeight: 700, color: s.is_active ? C.green : C.gray }}>{s.is_active ? "Active" : "Inactive"}</span>
        </div>
        {/* id badge */}
        <div style={{ position: "absolute", top: 10, left: 10, background: "rgba(7,8,10,0.7)", border: `1px solid ${C.border}`, borderRadius: 5, padding: "3px 7px", backdropFilter: "blur(6px)" }}>
          <span style={{ fontSize: 9, fontWeight: 800, color: C.textSec, fontFamily: "monospace" }}>#{s.id}</span>
        </div>
        {/* image count */}
        {s.images?.length > 1 && (
          <div style={{ position: "absolute", bottom: 8, right: 10, display: "flex", alignItems: "center", gap: 3, background: "rgba(7,8,10,0.7)", borderRadius: 5, padding: "2px 7px" }}>
            <svg width="10" height="10" fill="none" stroke={C.textSec} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            <span style={{ fontSize: 9, color: C.textSec, fontFamily: "monospace" }}>{s.images.length}</span>
          </div>
        )}
      </div>

      <div style={{ padding: "14px", flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
        {/* name + location */}
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, marginBottom: 3 }}>{s.name}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: C.textSec }}>
            <svg width="11" height="11" fill="none" stroke={C.textSec} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            {s.location}
          </div>
        </div>

        {/* rating */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <StarRating value={stars(s.rating)} size={14} />
          <span style={{ fontSize: 11, color: C.amber, fontWeight: 700 }}>{parseFloat(s.rating ?? 0).toFixed(1)}</span>
        </div>

        {/* stats row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
          {[
            { label: "$/hr",       value: `$${parseFloat(s.price_per_hour).toFixed(0)}`, color: C.green  },
            { label: "Bookings",   value: s.totalbookings ?? 0,                          color: C.blue   },
            { label: "Revenue",    value: `$${parseFloat(s.revenue ?? 0).toFixed(0)}`,   color: C.purple },
          ].map(st => (
            <div key={st.label} style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 7, padding: "6px 8px", textAlign: "center" }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: st.color, fontVariantNumeric: "tabular-nums" }}>{st.value}</div>
              <div style={{ fontSize: 9, color: C.textTert, textTransform: "uppercase", letterSpacing: "0.07em", marginTop: 2 }}>{st.label}</div>
            </div>
          ))}
        </div>

        {/* availability pills */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {(s.availability ?? []).map(av => (
            <span key={av.day} style={{ fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 5, background: C.blueDim, border: `1px solid ${C.blueBord}`, color: C.blue }}>
              {av.day.slice(0, 3)} {fmtTime(av.openTime)}–{fmtTime(av.closeTime)}
            </span>
          ))}
          {(s.availability ?? []).length === 0 && (
            <span style={{ fontSize: 10, color: C.textTert }}>No availability set</span>
          )}
        </div>

        {/* features */}
        {s.stadiumfeatures?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {s.stadiumfeatures.map(f => (
              <span key={f.name} style={{ fontSize: 10, color: C.textSec, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 4, padding: "2px 6px" }}>{f.name}</span>
            ))}
          </div>
        )}

        {/* edit button */}
        <button
          onClick={() => navigate(`/dashboard/stadium`, { state: { adminId: s.adminid } })}
          style={{ marginTop: "auto", width: "100%", padding: "9px", borderRadius: 9, background: hov ? C.amberDim : C.raised, border: `1px solid ${hov ? C.amberBord : C.border}`, color: hov ? C.amber : C.textSec, fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transition: "all .15s" }}>
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
          Edit Stadium
        </button>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function AllStadiumsPage() {
  const { data: raw, isLoading, isError } = useGetSuperAdminStadiumsQuery();
const navigate=useNavigate()
  const [search,      setSearch]      = useState("");
  const [searchFocus, setSearchFocus] = useState(false);
  const [statusFilter,setStatusFilter]= useState("all");
  const [sortBy,      setSortBy]      = useState("id");
  const [modal,       setModal]       = useState(null); // null | { mode:"add" } | { mode:"edit", stadium }

  const stadiums = raw?.data ?? [];

  const filtered = useMemo(() => {
    let list = [...stadiums];
    if (statusFilter === "active")   list = list.filter(s => s.is_active);
    if (statusFilter === "inactive") list = list.filter(s => !s.is_active);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(s => s.name?.toLowerCase().includes(q) || s.location?.toLowerCase().includes(q) || String(s.id).includes(q));
    }
    if (sortBy === "revenue")  list.sort((a, b) => parseFloat(b.revenue ?? 0) - parseFloat(a.revenue ?? 0));
    if (sortBy === "rating")   list.sort((a, b) => parseFloat(b.rating ?? 0) - parseFloat(a.rating ?? 0));
    if (sortBy === "bookings") list.sort((a, b) => parseInt(b.totalbookings ?? 0) - parseInt(a.totalbookings ?? 0));
    if (sortBy === "id")       list.sort((a, b) => a.id - b.id);
    return list;
  }, [stadiums, statusFilter, search, sortBy]);

  // summary stats
  const totalRevenue  = stadiums.reduce((s, st) => s + parseFloat(st.revenue ?? 0), 0);
  const totalBookings = stadiums.reduce((s, st) => s + parseInt(st.totalbookings ?? 0), 0);
  const activeCount   = stadiums.filter(s => s.is_active).length;

  const handleSave = async (form, id) => {
    // wire up your mutation here: e.g. await createStadium(form) or await updateStadium({id, ...form})
    console.log(id ? "UPDATE" : "CREATE", form);
  };

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}} @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "13px 22px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 20, flexWrap: "wrap" }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="14" height="14" fill="none" stroke={C.purple} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, lineHeight: 1.1 }}>All Stadiums</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Super admin · Manage all venues</div>
        </div>

        {/* summary chips */}
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            { label: "Total",    value: stadiums.length, color: C.text   },
            { label: "Active",   value: activeCount,     color: C.green  },
            { label: "Revenue",  value: `$${totalRevenue.toFixed(0)}`, color: C.purple },
            { label: "Bookings", value: totalBookings,   color: C.blue   },
          ].map(c => (
            <div key={c.label} style={{ display: "flex", flexDirection: "column", gap: 1, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 12px", minWidth: 50 }}>
              <span style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, fontWeight: 700 }}>{c.label}</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: c.color, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{c.value}</span>
            </div>
          ))}
        </div>

        {/* add button */}
        <button
          onClick={() => navigate(`/dashboard/addstadium`)}
          style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, background: C.blueDim, border: `1px solid ${C.blueBord}`, borderRadius: 9, padding: "8px 14px", fontSize: 12, fontWeight: 700, color: C.blue, cursor: "pointer" }}>
          <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          Add Stadium
        </button>
      </div>

      <div style={{ maxWidth: 1500, margin: "0 auto", padding: "18px 22px" }}>

        {/* ── filter toolbar ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
          {/* status tabs */}
          <div style={{ display: "flex", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 9, padding: "4px 5px", gap: 2 }}>
            {[{ k: "all", l: "All" }, { k: "active", l: "Active" }, { k: "inactive", l: "Inactive" }].map(f => (
              <button key={f.k} onClick={() => setStatusFilter(f.k)}
                style={{ padding: "5px 12px", borderRadius: 6, fontSize: 12, fontWeight: statusFilter === f.k ? 700 : 500, background: statusFilter === f.k ? C.raised : "transparent", border: statusFilter === f.k ? `1px solid ${C.border}` : "1px solid transparent", color: statusFilter === f.k ? C.text : C.textSec, cursor: "pointer", transition: "all .15s" }}>
                {f.l}
              </button>
            ))}
          </div>

          {/* sort */}
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}
            style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: "7px 12px", fontSize: 12, color: C.textSec, outline: "none", cursor: "pointer" }}>
            <option value="id">Sort: Default</option>
            <option value="revenue">Sort: Revenue</option>
            <option value="bookings">Sort: Bookings</option>
            <option value="rating">Sort: Rating</option>
          </select>

          {/* search */}
          <div style={{ position: "relative", marginLeft: "auto" }}>
            <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24"
              style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur={() => setSearchFocus(false)}
              placeholder="Search stadiums…"
              style={{ background: C.surface, border: `1px solid ${searchFocus ? C.blue : C.border}`, borderRadius: 8, padding: "7px 12px 7px 30px", fontSize: 12, color: C.text, outline: "none", width: 220, boxSizing: "border-box", transition: "border-color .15s" }}
            />
          </div>

          {/* result count */}
          <div style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 7, padding: "6px 11px", fontSize: 11, color: C.textSec }}>
            <span style={{ color: C.text, fontWeight: 700 }}>{filtered.length}</span> stadiums
          </div>
        </div>

        {/* ── grid ── */}
        {isLoading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 14 }}>
            {[...Array(6)].map((_, i) => (
              <div key={i} style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
                <Sk h={160} br={0} />
                <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                  <Sk h={16} w="70%" />
                  <Sk h={12} w="50%" />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
                    <Sk h={48} br={7} /><Sk h={48} br={7} /><Sk h={48} br={7} />
                  </div>
                  <Sk h={34} br={9} />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "80px 0", gap: 10 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: C.redDim, border: `1px solid ${C.redBord}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="20" height="20" fill="none" stroke={C.red} strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <span style={{ fontSize: 13, color: C.textSec }}>Failed to load stadiums</span>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "80px 0", gap: 10 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="20" height="20" fill="none" stroke={C.textTert} strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
            </div>
            <span style={{ fontSize: 13, color: C.textTert }}>No stadiums found</span>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 14 }}>
            {filtered.map(s => (
              <StadiumCard key={s.id} s={s} onEdit={st => setModal({ mode: "edit", stadium: st })} />
            ))}
          </div>
        )}
      </div>

      {/* ── modal ── */}
      {modal && (
        <StadiumModal
          mode={modal.mode}
          stadium={modal.stadium}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

export default AllStadiumsPage;