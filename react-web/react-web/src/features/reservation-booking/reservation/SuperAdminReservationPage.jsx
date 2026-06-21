import React, { useState, useMemo } from "react";
import { useGetAllReservationsQuery } from "../reservationApi";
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
  blue:    "#3b82f6", blueDim: "rgba(59,130,246,0.10)",  blueBord: "rgba(59,130,246,0.22)",
  green:   "#22c55e", greenDim:"rgba(34,197,94,0.10)",   greenBord:"rgba(34,197,94,0.22)",
  amber:   "#f59e0b", amberDim:"rgba(245,158,11,0.10)",  amberBord:"rgba(245,158,11,0.22)",
  red:     "#ef4444", redDim:  "rgba(239,68,68,0.10)",   redBord:  "rgba(239,68,68,0.22)",
  purple:  "#a78bfa", purpleDim:"rgba(167,139,250,0.10)",purpleBord:"rgba(167,139,250,0.22)",
  gray:    "#64748b", grayDim: "rgba(100,116,139,0.10)", grayBord: "rgba(100,116,139,0.22)",
};

const STATUS_CFG = {
  verified:  { color: C.green,  dim: C.greenDim,  bord: C.greenBord  },
  pending:   { color: C.amber,  dim: C.amberDim,  bord: C.amberBord  },
  expired:   { color: C.gray,   dim: C.grayDim,   bord: C.grayBord   },
  rejected:  { color: C.red,    dim: C.redDim,    bord: C.redBord    },
  cancelled: { color: C.red,    dim: C.redDim,    bord: C.redBord    },
};

// ─── helpers ──────────────────────────────────────────────────────────────────
const fmtTime = (t = "") => t.slice(0, 5);
const fmtDate = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const initials = (name = "") => name.split(" ").slice(0, 2).map(w => w[0]?.toUpperCase()).join("") || "?";

function inRange(dateStr, range) {
  if (range === "all") return true;
  const d = new Date(dateStr), now = new Date();
  if (range === "today")      return d.toDateString() === now.toDateString();
  if (range === "this_week")  { const s = new Date(now); s.setDate(now.getDate() - now.getDay()); return d >= s; }
  if (range === "this_month") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  return true;
}

// ─── atoms ────────────────────────────────────────────────────────────────────
function Sk({ h = 16, w = "100%", br = 6 }) {
  return <div style={{ height: h, width: w, background: C.raised, borderRadius: br, animation: "pulse 1.5s infinite" }} />;
}

function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status?.toLowerCase()] ?? { color: C.gray, dim: C.grayDim, bord: C.grayBord };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 5, background: cfg.dim, border: `1px solid ${cfg.bord}`, color: cfg.color, textTransform: "capitalize", letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: cfg.color, display: "inline-block" }} />
      {status}
    </span>
  );
}

function FilterTab({ label, active, color, dim, bord, onClick }) {
  return (
    <button onClick={onClick}
      style={{ padding: "5px 12px", borderRadius: 7, fontSize: 12, fontWeight: active ? 700 : 500, background: active ? dim : "transparent", border: active ? `1px solid ${bord}` : "1px solid transparent", color: active ? color : C.textSec, cursor: "pointer", transition: "all .15s", whiteSpace: "nowrap" }}>
      {label}
    </button>
  );
}

function KpiCard({ label, value, sub, color, dim, bord, icon }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "15px", position: "relative", overflow: "hidden", flex: 1, minWidth: 160 }}>
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg,transparent,${color},transparent)` }} />
      <div style={{ position: "absolute", right: 13, top: 13, width: 30, height: 30, borderRadius: 8, background: dim, border: `1px solid ${bord}`, display: "flex", alignItems: "center", justifyContent: "center", color }}>{icon}</div>
      <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.12em", color: C.textTert, fontWeight: 700, marginBottom: 7 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1, color, fontVariantNumeric: "tabular-nums", marginBottom: 3 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: C.textSec }}>{sub}</div>}
    </div>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────
function ReservationRow({ b, isLast }) {
  const [hov, setHov] = useState(false);
  const cfg = STATUS_CFG[b.status?.toLowerCase()] ?? { color: C.gray };
  const date = new Date(b.booking_date);

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ display: "grid", gridTemplateColumns: "40px 2fr 1.6fr 1.2fr 100px 90px 90px", alignItems: "center", gap: 12, padding: "11px 16px", borderBottom: isLast ? "none" : `1px solid ${C.border}`, background: hov ? C.raised : "transparent", transition: "background .12s", position: "relative" }}
    >
      {/* left status stripe */}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: cfg.color, opacity: hov ? 1 : 0, transition: "opacity .15s", borderRadius: "0 2px 2px 0" }} />

      {/* id */}
      <span style={{ fontSize: 10, fontWeight: 800, color: C.textTert, fontFamily: "monospace", textAlign: "center" }}>#{b.id}</span>

      {/* customer */}
      <div style={{ display: "flex", alignItems: "center", gap: 9, minWidth: 0 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: C.blueDim, border: `1px solid ${C.blueBord}`, flexShrink: 0, overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: C.blue }}>
          {b.profile_image
            ? <img src={`http://localhost:3000/${b.profile_image}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" />
            : initials(b.user_name)}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.user_name}</div>
          <div style={{ fontSize: 10, color: C.textTert, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.email}</div>
        </div>
      </div>

      {/* stadium */}
      <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
        <svg width="11" height="11" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
        <span style={{ fontSize: 11, color: C.textSec, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.stadium_name}</span>
      </div>

      {/* date + time */}
      <div>
        <div style={{ fontSize: 11, fontWeight: 600, color: C.textSec }}>{fmtDate(date)}</div>
        <div style={{ fontSize: 10, color: C.textTert, fontFamily: "monospace", marginTop: 1 }}>{fmtTime(b.start_time)} – {fmtTime(b.end_time)}</div>
      </div>

      {/* price */}
      <div style={{ fontSize: 13, fontWeight: 800, color: C.green, fontVariantNumeric: "tabular-nums", textAlign: "right" }}>
        ${parseFloat(b.total_price).toFixed(2)}
      </div>

      {/* status */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <StatusBadge status={b.status} />
      </div>
    </div>
  );
}

// ─── StatusBar ────────────────────────────────────────────────────────────────
function StatusBar({ label, count, total, color }) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: color, flexShrink: 0 }} />
        <span style={{ fontSize: 11, fontWeight: 600, color: C.textSec, textTransform: "capitalize", flex: 1 }}>{label}</span>
        <span style={{ fontSize: 11, fontWeight: 800, color, fontVariantNumeric: "tabular-nums" }}>{count}</span>
        <span style={{ fontSize: 10, color: C.textTert, width: 32, textAlign: "right" }}>{pct}%</span>
      </div>
      <div style={{ height: 5, background: C.border, borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width .6s ease" }} />
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function SuperAdminReservationPage() {
  const { data: raw, isLoading, error } = useGetAllReservationsQuery();

  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRange,    setDateRange]    = useState("all");
  const [search,       setSearch]       = useState("");
  const [searchFocus,  setSearchFocus]  = useState(false);
  const [sortDir,      setSortDir]      = useState("desc");

  const reservations = raw?.data ?? [];

  // ── filtered ──────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...reservations];
    if (statusFilter !== "all") list = list.filter(b => b.status?.toLowerCase() === statusFilter);
    if (dateRange !== "all")    list = list.filter(b => inRange(b.booking_date, dateRange));
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(b =>
        b.user_name?.toLowerCase().includes(q) ||
        b.email?.toLowerCase().includes(q) ||
        b.stadium_name?.toLowerCase().includes(q) ||
        String(b.id).includes(q)
      );
    }
    list.sort((a, b) => {
      const diff = new Date(b.booking_date) - new Date(a.booking_date);
      return sortDir === "desc" ? diff : -diff;
    });
    return list;
  }, [reservations, statusFilter, dateRange, search, sortDir]);

  // ── stats ─────────────────────────────────────────────────────────────────
  const totalRevenue = useMemo(() =>
    reservations.filter(b => b.status === "verified").reduce((s, b) => s + parseFloat(b.total_price ?? 0), 0),
  [reservations]);

  const statusCounts = useMemo(() => {
    const c = {};
    reservations.forEach(b => { const k = b.status ?? "unknown"; c[k] = (c[k] ?? 0) + 1; });
    return c;
  }, [reservations]);

  const filteredRevenue = useMemo(() =>
    filtered.filter(b => b.status === "verified").reduce((s, b) => s + parseFloat(b.total_price ?? 0), 0),
  [filtered]);

  const KPIS = [
    { label: "Total Reservations", value: reservations.length,                      sub: `${filtered.length} shown`,        color: C.text,   dim: C.raised,      bord: C.border,
      icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg> },
    { label: "Total Revenue",       value: `$${totalRevenue.toFixed(0)}`,            sub: "from verified bookings",           color: C.green,  dim: C.greenDim,    bord: C.greenBord,
      icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label: "Verified",            value: statusCounts.verified  ?? 0,              sub: `${Math.round(((statusCounts.verified ?? 0) / reservations.length) * 100) || 0}% completion`, color: C.blue,   dim: C.blueDim,     bord: C.blueBord,
      icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label: "Expired",             value: statusCounts.expired   ?? 0,              sub: "auto-cancelled",                  color: C.gray,   dim: C.grayDim,     bord: C.grayBord,
      icon: <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
  ];

  const STATUS_FILTERS = [
    { key: "all",      label: "All",      color: C.text,  dim: C.raised,   bord: C.border   },
    { key: "verified", label: "Verified", color: C.green, dim: C.greenDim, bord: C.greenBord },
    { key: "pending",  label: "Pending",  color: C.amber, dim: C.amberDim, bord: C.amberBord },
    { key: "expired",  label: "Expired",  color: C.gray,  dim: C.grayDim,  bord: C.grayBord  },
    { key: "rejected", label: "Rejected", color: C.red,   dim: C.redDim,   bord: C.redBord   },
  ];

  const DATE_FILTERS = [
    { key: "all",        label: "All time"   },
    { key: "today",      label: "Today"      },
    { key: "this_week",  label: "This week"  },
    { key: "this_month", label: "This month" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "13px 22px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 20, flexWrap: "wrap" }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="14" height="14" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, lineHeight: 1.1 }}>All Reservations</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Super admin · Full booking overview</div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6, background: C.greenDim, border: `1px solid ${C.greenBord}`, borderRadius: 6, padding: "4px 10px" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.green, display: "inline-block" }} />
          <span style={{ fontSize: 11, color: C.green, fontWeight: 700 }}>{reservations.length} total</span>
        </div>
      </div>

      <div style={{ maxWidth: 1500, margin: "0 auto", padding: "18px 22px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* ── KPIs ── */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {isLoading
            ? [...Array(4)].map((_, i) => <div key={i} style={{ flex: 1, minWidth: 160 }}><Sk h={90} br={14} /></div>)
            : KPIS.map(k => <KpiCard key={k.label} {...k} />)
          }
        </div>

        {/* ── filters ── */}
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>

          {/* status */}
          <div style={{ display: "flex", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "4px 5px", gap: 2 }}>
            {STATUS_FILTERS.map(f => (
              <FilterTab key={f.key} label={f.label} active={statusFilter === f.key} color={f.color} dim={f.dim} bord={f.bord} onClick={() => setStatusFilter(f.key)} />
            ))}
          </div>

          {/* date range */}
          <div style={{ display: "flex", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "4px 5px", gap: 2 }}>
            {DATE_FILTERS.map(f => (
              <FilterTab key={f.key} label={f.label} active={dateRange === f.key} color={C.blue} dim={C.blueDim} bord={C.blueBord} onClick={() => setDateRange(f.key)} />
            ))}
          </div>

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
              onBlur ={() => setSearchFocus(false)}
              placeholder="Name, email, stadium, ID…"
              style={{ background: C.raised, border: `1px solid ${searchFocus ? C.blue : C.border}`, borderRadius: 8, padding: "7px 12px 7px 30px", fontSize: 12, color: C.text, outline: "none", width: 240, boxSizing: "border-box", transition: "border-color .15s" }}
            />
          </div>
        </div>

        {/* ── main content row ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 14, alignItems: "start" }}>

          {/* ── table ── */}
          <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden" }}>

            {/* table header */}
            <div style={{ display: "grid", gridTemplateColumns: "40px 2fr 1.6fr 1.2fr 100px 90px 90px", gap: 12, padding: "10px 16px", borderBottom: `1px solid ${C.border}`, background: C.raised }}>
              {["#", "Customer", "Stadium", "Date & Time", "Amount", "Status", ""].map((h, i) => (
                <div key={i} style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, display: "flex", alignItems: "center", gap: 4, textAlign: i === 0 ? "center" : "left" }}>
                  {h}
                  {h === "Date & Time" && (
                    <button onClick={() => setSortDir(d => d === "desc" ? "asc" : "desc")}
                      style={{ background: "none", border: "none", cursor: "pointer", color: C.textTert, padding: 0, display: "flex", alignItems: "center" }}>
                      <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        {sortDir === "desc"
                          ? <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12"/>
                          : <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4"/>
                        }
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* result info bar */}
            <div style={{ padding: "7px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 11, color: C.textSec }}>
                <span style={{ color: C.text, fontWeight: 700 }}>{filtered.length}</span> reservations
              </span>
              {filtered.length > 0 && filteredRevenue > 0 && (
                <>
                  <span style={{ color: C.textTert, fontSize: 11 }}>·</span>
                  <span style={{ fontSize: 11, color: C.green, fontWeight: 700 }}>${filteredRevenue.toFixed(2)} revenue</span>
                </>
              )}
              {(statusFilter !== "all" || dateRange !== "all" || search) && (
                <button onClick={() => { setStatusFilter("all"); setDateRange("all"); setSearch(""); }}
                  style={{ marginLeft: "auto", fontSize: 11, color: C.red, background: "none", border: "none", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                  <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                  Clear filters
                </button>
              )}
            </div>

            {/* rows */}
            {isLoading ? (
              [...Array(7)].map((_, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "40px 2fr 1.6fr 1.2fr 100px 90px 90px", gap: 12, padding: "12px 16px", borderBottom: `1px solid ${C.border}` }}>
                  <Sk h={12} w={28} br={4} />
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Sk h={32} w={32} br={16}/><div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}><Sk h={11}/><Sk h={9} w="70%"/></div></div>
                  <Sk h={11} /><Sk h={11} /><Sk h={14} w={60} br={5}/><Sk h={22} w={70} br={5}/>
                  <div />
                </div>
              ))
            ) : error ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "60px 20px", gap: 10 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: C.redDim, border: `1px solid ${C.redBord}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="20" height="20" fill="none" stroke={C.red} strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                </div>
                <span style={{ fontSize: 13, color: C.textSec }}>Failed to load reservations</span>
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "60px 20px", gap: 10 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="20" height="20" fill="none" stroke={C.textTert} strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
                </div>
                <span style={{ fontSize: 13, color: C.textTert }}>No reservations match your filters</span>
              </div>
            ) : (
              filtered.map((b, i) => (
                <ReservationRow key={b.id} b={b} isLast={i === filtered.length - 1} />
              ))
            )}
          </div>

          {/* ── right sidebar ── */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

            {/* status breakdown */}
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px" }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, marginBottom: 12 }}>Status Breakdown</div>
              {isLoading
                ? <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{[...Array(4)].map((_, i) => <Sk key={i} h={28} br={4} />)}</div>
                : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {Object.entries(STATUS_CFG).map(([key, cfg]) => (
                      (statusCounts[key] ?? 0) > 0 && (
                        <StatusBar key={key} label={key} count={statusCounts[key] ?? 0} total={reservations.length} color={cfg.color} />
                      )
                    ))}
                  </div>
                )
              }
            </div>

            {/* top customers */}
            {!isLoading && reservations.length > 0 && (() => {
              const customerMap = {};
              reservations.forEach(b => {
                const k = b.user_name;
                if (!customerMap[k]) customerMap[k] = { name: k, image: b.profile_image, count: 0, revenue: 0 };
                customerMap[k].count++;
                if (b.status === "verified") customerMap[k].revenue += parseFloat(b.total_price ?? 0);
              });
              const top = Object.values(customerMap).sort((a, b) => b.count - a.count).slice(0, 5);
              return (
                <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, padding: "14px" }}>
                  <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, marginBottom: 12 }}>Top Customers</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {top.map((c, i) => (
                      <div key={c.name} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontSize: 10, fontWeight: 800, color: C.textTert, width: 14, textAlign: "center" }}>{i + 1}</span>
                        <div style={{ width: 28, height: 28, borderRadius: "50%", background: C.blueDim, border: `1px solid ${C.blueBord}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, color: C.blue, overflow: "hidden", flexShrink: 0 }}>
                          {c.image ? <img src={`http://localhost:3000/${c.image}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="" /> : initials(c.name)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.name}</div>
                          <div style={{ fontSize: 10, color: C.textTert }}>{c.count} booking{c.count !== 1 ? "s" : ""}</div>
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 800, color: C.green }}>${c.revenue.toFixed(0)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SuperAdminReservationPage;