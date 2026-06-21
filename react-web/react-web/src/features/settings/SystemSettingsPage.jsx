import React, { useState, useMemo } from "react";
import { useGetAllSettingsQuery,useEditSettingMutation } from "../auth/authApi";

// ─── tokens ───────────────────────────────────────────────────────────────────
const C = {
  page:     "#07080a",
  surface:  "#0d0e12",
  raised:   "#111318",
  card:     "#12141a",
  border:   "#1a1d26",
  bordHov:  "#252836",
  text:     "#f1f5f9",
  textSec:  "#64748b",
  textTert: "#2d3245",
  blue:     "#3b82f6", blueDim:   "rgba(59,130,246,0.1)",   blueBord:   "rgba(59,130,246,0.22)",
  green:    "#22c55e", greenDim:  "rgba(34,197,94,0.1)",    greenBord:  "rgba(34,197,94,0.22)",
  amber:    "#f59e0b", amberDim:  "rgba(245,158,11,0.1)",   amberBord:  "rgba(245,158,11,0.22)",
  red:      "#ef4444", redDim:    "rgba(239,68,68,0.1)",    redBord:    "rgba(239,68,68,0.22)",
  purple:   "#a78bfa", purpleDim: "rgba(167,139,250,0.1)",  purpleBord: "rgba(167,139,250,0.22)",
  gray:     "#64748b", grayDim:   "rgba(100,116,139,0.1)",  grayBord:   "rgba(100,116,139,0.22)",
};

// ─── section definitions ──────────────────────────────────────────────────────
const SECTIONS = [
  {
    key: "platform",
    label: "Platform Fee",
    icon: (color) => <svg width="14" height="14" fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>,
    color: C.blue, dim: C.blueDim, bord: C.blueBord,
    keys: ["platform_fee_percentage", "platform_fee_type"],
  },
  {
    key: "points",
    label: "Points System",
    icon: (color) => <svg width="14" height="14" fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/></svg>,
    color: C.amber, dim: C.amberDim, bord: C.amberBord,
    keys: ["points_enabled", "points_earn_rate", "points_redeem_rate", "points_on_verified_only", "cash_points_enabled", "points_min_redeem", "points_max_redeem_percentage", "points_max_earn_per_booking"],
  },
  {
    key: "payment",
    label: "Payment",
    icon: (color) => <svg width="14" height="14" fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>,
    color: C.green, dim: C.greenDim, bord: C.greenBord,
    keys: ["allow_cash_payment", "require_cash_admin_approval", "auto_confirm_online_payment", "allow_partial_payment_with_points"],
  },
  {
    key: "booking",
    label: "Booking",
    icon: (color) => <svg width="14" height="14" fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>,
    color: C.purple, dim: C.purpleDim, bord: C.purpleBord,
    keys: ["booking_cancellation_hours"],
  },
  {
    key: "notifications",
    label: "Notifications",
    icon: (color) => <svg width="14" height="14" fill="none" stroke={color} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>,
    color: C.blue, dim: C.blueDim, bord: C.blueBord,
    keys: ["notify_on_booking", "notify_on_payment"],
  },
];

// ─── type detection ───────────────────────────────────────────────────────────
const isBool   = v => v === "true" || v === "false";
const isNumber = v => !isBool(v) && !isNaN(Number(v)) && v.trim() !== "";

// ─── Toggle switch ────────────────────────────────────────────────────────────
function Toggle({ checked, onChange, disabled, color }) {
  return (
    <button
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      style={{
        width: 40, height: 22, borderRadius: 11, border: "none", cursor: disabled ? "not-allowed" : "pointer",
        background: checked ? color : C.border,
        position: "relative", transition: "background .2s", flexShrink: 0, opacity: disabled ? 0.5 : 1,
        outline: "none",
      }}
    >
      <span style={{
        position: "absolute", top: 3, left: checked ? 21 : 3,
        width: 16, height: 16, borderRadius: "50%",
        background: C.text, transition: "left .2s",
      }} />
    </button>
  );
}

// ─── SettingRow ───────────────────────────────────────────────────────────────
function SettingRow({ setting, color, onSave, isSaving }) {
  const [editValue, setEditValue]   = useState(setting.value);
  const [editing,   setEditing]     = useState(false);
  const [inputFocus, setInputFocus] = useState(false);

  const bool   = isBool(setting.value);
  const number = isNumber(setting.value);
  const dirty  = editValue !== setting.value;

  const handleBoolToggle = (newBool) => {
    onSave(setting.id, String(newBool));
  };

  const handleSave = () => {
    if (!dirty) { setEditing(false); return; }
    onSave(setting.id, editValue, () => setEditing(false));
  };

  const handleCancel = () => {
    setEditValue(setting.value);
    setEditing(false);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 16px", borderBottom: `1px solid ${C.border}` }}>
      {/* key + description */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: C.text, fontFamily: "monospace" }}>{setting.key}</div>
        <div style={{ fontSize: 11, color: C.textSec, marginTop: 2 }}>{setting.description}</div>
      </div>

      {/* control */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        {bool ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, color: setting.value === "true" ? color : C.textTert, fontWeight: 600 }}>
              {setting.value === "true" ? "Enabled" : "Disabled"}
            </span>
            <Toggle
              checked={setting.value === "true"}
              onChange={handleBoolToggle}
              disabled={isSaving}
              color={color}
            />
          </div>
        ) : editing ? (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input
              type={number ? "number" : "text"}
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              onFocus={() => setInputFocus(true)}
              onBlur={() => setInputFocus(false)}
              onKeyDown={e => { if (e.key === "Enter") handleSave(); if (e.key === "Escape") handleCancel(); }}
              autoFocus
              style={{ width: 100, background: C.card, border: `1px solid ${inputFocus ? color : C.border}`, borderRadius: 7, padding: "5px 9px", fontSize: 12, color: C.text, outline: "none", fontFamily: number ? "monospace" : undefined, textAlign: number ? "right" : "left" }}
            />
            <button
              onClick={handleSave}
              disabled={isSaving}
              style={{ padding: "5px 10px", borderRadius: 7, background: `${color}20`, border: `1px solid ${color}40`, color, fontSize: 11, fontWeight: 700, cursor: isSaving ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 4 }}
            >
              {isSaving
                ? <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                : <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
              }
              Save
            </button>
            <button
              onClick={handleCancel}
              style={{ padding: "5px 8px", borderRadius: 7, background: C.raised, border: `1px solid ${C.border}`, color: C.textSec, fontSize: 11, cursor: "pointer" }}
            >
              ✕
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color, fontFamily: "monospace", background: `${color}12`, border: `1px solid ${color}28`, padding: "3px 10px", borderRadius: 6 }}>
              {setting.value}
            </span>
            <button
              onClick={() => setEditing(true)}
              style={{ width: 28, height: 28, borderRadius: 7, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.textSec, transition: "all .15s" }}
            >
              <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
            </button>
          </div>
        )}

        {/* active dot */}
        <div style={{ width: 6, height: 6, borderRadius: "50%", background: setting.is_active ? C.green : C.gray, flexShrink: 0 }} title={setting.is_active ? "Active" : "Inactive"} />
      </div>
    </div>
  );
}

// ─── SectionCard ──────────────────────────────────────────────────────────────
function SectionCard({ section, settingsMap, onSave, savingId }) {
  const rows = section.keys.map(k => settingsMap[k]).filter(Boolean);
  if (rows.length === 0) return null;

  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
      {/* header */}
      <div style={{ padding: "13px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10, background: C.raised }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: section.dim, border: `1px solid ${section.bord}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          {section.icon(section.color)}
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{section.label}</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>{rows.length} setting{rows.length !== 1 ? "s" : ""}</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: section.color }} />
          <span style={{ fontSize: 10, color: C.textSec }}>All active</span>
        </div>
      </div>

      {/* rows */}
      {rows.map(s => (
        <SettingRow
          key={s.id}
          setting={s}
          color={section.color}
          onSave={onSave}
          isSaving={savingId === s.id}
        />
      ))}
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}>
      {toasts.map(t => (
        <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, background: C.surface, border: `1px solid ${t.error ? C.redBord : C.greenBord}`, borderRadius: 10, padding: "10px 14px", fontSize: 12, color: t.error ? C.red : C.green, fontWeight: 600, boxShadow: "0 4px 20px rgba(0,0,0,0.4)", minWidth: 220 }}>
          {t.error
            ? <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
            : <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
          }
          {t.message}
        </div>
      ))}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function SystemSettingsPage() {
  const { data: settingsData, isLoading, error } = useGetAllSettingsQuery();
  // const [updateSetting] = useUpdateSettingMutation();

  const [savingId,    setSavingId]    = useState(null);
  const [toasts,      setToasts]      = useState([]);
  const [search,      setSearch]      = useState("");
  const [searchFocus, setSearchFocus] = useState(false);
  const [editSetting] = useEditSettingMutation();
  const addToast = (message, isError = false) => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, error: isError }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  };

  // build a key → setting map
  const settingsMap = useMemo(() => {
    const list = settingsData?.data ?? [];
    return Object.fromEntries(list.map(s => [s.key, s]));
  }, [settingsData]);

  // all settings flat list for search
  const allSettings = settingsData?.data ?? [];

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    const q = search.toLowerCase();
    return allSettings.filter(s =>
      s.key.toLowerCase().includes(q) ||
      s.description?.toLowerCase().includes(q) ||
      s.value.toLowerCase().includes(q)
    );
  }, [search, allSettings]);

  const handleSave = async (id, newValue, onDone) => {
    setSavingId(id);
    try {
      await editSetting({ id, value: newValue }).unwrap();
      addToast("Setting updated successfully");
      onDone?.();
    } catch (err) {
      addToast(err?.data?.message ?? "Failed to update setting", true);
    } finally {
      setSavingId(null);
    }
  };

  if (isLoading) return (
    <div style={{ minHeight: "100vh", background: C.page, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width="28" height="28" fill="none" stroke={C.purple} strokeWidth="2" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  if (error) return (
    <div style={{ minHeight: "100vh", background: C.page, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 10 }}>
      <div style={{ width: 44, height: 44, borderRadius: 12, background: C.redDim, border: `1px solid ${C.redBord}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="20" height="20" fill="none" stroke={C.red} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
      </div>
      <span style={{ fontSize: 13, color: C.textSec }}>Failed to load settings</span>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "12px 24px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 15, flexWrap: "wrap" }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="15" height="15" fill="none" stroke={C.purple} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, lineHeight: 1.1 }}>System Settings</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Super admin · platform-wide configuration</div>
        </div>

        {/* search */}
        <div style={{ marginLeft: "auto", position: "relative" }}>
          <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            onFocus={() => setSearchFocus(true)}
            onBlur={() => setSearchFocus(false)}
            placeholder="Search settings…"
            style={{ background: C.raised, border: `1px solid ${searchFocus ? C.purple : C.border}`, borderRadius: 8, padding: "7px 12px 7px 30px", fontSize: 12, color: C.text, outline: "none", width: 220, boxSizing: "border-box", transition: "border-color .15s" }}
          />
        </div>

        {/* total count */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 7, padding: "6px 11px", fontSize: 11, color: C.textSec }}>
          <span style={{ color: C.text, fontWeight: 700 }}>{allSettings.length}</span> settings
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "20px 22px", display: "flex", flexDirection: "column", gap: 14 }}>

        {/* ── search results ── */}
        {search.trim() ? (
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, background: C.raised, display: "flex", alignItems: "center", gap: 8 }}>
              <svg width="13" height="13" fill="none" stroke={C.textSec} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.textSec }}>
                {searchResults.length} result{searchResults.length !== 1 ? "s" : ""} for "{search}"
              </span>
            </div>
            {searchResults.length === 0 ? (
              <div style={{ padding: "32px", textAlign: "center", color: C.textTert, fontSize: 13 }}>No settings match your search</div>
            ) : (
              searchResults.map(s => {
                const section = SECTIONS.find(sec => sec.keys.includes(s.key));
                return (
                  <SettingRow
                    key={s.id}
                    setting={s}
                    color={section?.color ?? C.blue}
                    onSave={handleSave}
                    isSaving={savingId === s.id}
                  />
                );
              })
            )}
          </div>
        ) : (
          <>
            {/* ── section cards ── */}
            {SECTIONS.map(section => (
              <SectionCard
                key={section.key}
                section={section}
                settingsMap={settingsMap}
                onSave={handleSave}
                savingId={savingId}
              />
            ))}

            {/* ── uncategorized ── */}
            {(() => {
              const categorized = new Set(SECTIONS.flatMap(s => s.keys));
              const orphans = allSettings.filter(s => !categorized.has(s.key));
              if (orphans.length === 0) return null;
              return (
                <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>
                  <div style={{ padding: "13px 16px", borderBottom: `1px solid ${C.border}`, background: C.raised, display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 30, height: 30, borderRadius: 8, background: C.grayDim, border: `1px solid ${C.grayBord}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="14" height="14" fill="none" stroke={C.gray} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Other</div>
                      <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>{orphans.length} uncategorized setting{orphans.length !== 1 ? "s" : ""}</div>
                    </div>
                  </div>
                  {orphans.map(s => (
                    <SettingRow key={s.id} setting={s} color={C.gray} onSave={handleSave} isSaving={savingId === s.id} />
                  ))}
                </div>
              );
            })()}
          </>
        )}
      </div>

      <Toast toasts={toasts} />
    </div>
  );
}

export default SystemSettingsPage;