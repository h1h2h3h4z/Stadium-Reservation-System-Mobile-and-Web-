import React, { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { getUserDetails } from "../auth/authSelectors";
import { useGetPaymentsAdminQuery } from "../reservation-booking/reservationApi";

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
  gray:    "#64748b", grayDim: "rgba(100,116,139,0.10)",grayBord: "rgba(100,116,139,0.22)",
};

// ─── config maps ──────────────────────────────────────────────────────────────
const STATUS_CFG = {
  verified: { color: C.green,  dim: C.greenDim,  bord: C.greenBord,  label: "Verified" },
  pending:  { color: C.amber,  dim: C.amberDim,  bord: C.amberBord,  label: "Pending"  },
  rejected: { color: C.red,    dim: C.redDim,    bord: C.redBord,    label: "Rejected" },
};

const METHOD_CFG = {
  card:  { color: C.blue,   dim: C.blueDim,   bord: C.blueBord,   icon: "💳" },
  cash:  { color: C.green,  dim: C.greenDim,  bord: C.greenBord,  icon: "💵" },
  whish: { color: C.purple, dim: C.purpleDim, bord: C.purpleBord, icon: "📱" },
  omt:   { color: C.cyan,   dim: C.cyanDim,   bord: C.cyanBord,   icon: "🏦" },
};

const DATE_RANGES = [
  { key: "all",        label: "All time"   },
  { key: "today",      label: "Today"      },
  { key: "this_week",  label: "This week"  },
  { key: "this_month", label: "This month" },
];

// ─── helpers ──────────────────────────────────────────────────────────────────
const initials = (name = "") =>
  name.split(" ").slice(0, 2).map(w => w[0]?.toUpperCase()).join("") || "?";

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const fmtTime = (d) =>
  new Date(d).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

function inRange(dateStr, range) {
  if (range === "all") return true;
  const d = new Date(dateStr);
  const now = new Date();
  if (range === "today") {
    return d.toDateString() === now.toDateString();
  }
  if (range === "this_week") {
    const start = new Date(now); start.setDate(now.getDate() - now.getDay());
    return d >= start;
  }
  if (range === "this_month") {
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }
  return true;
}

// ─── atoms ────────────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status] ?? { color: C.gray, dim: C.grayDim, bord: C.grayBord, label: status };
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:10, fontWeight:700, padding:"3px 8px", borderRadius:5, background:cfg.dim, border:`1px solid ${cfg.bord}`, color:cfg.color, textTransform:"capitalize", letterSpacing:"0.04em", whiteSpace:"nowrap" }}>
      <span style={{ width:5, height:5, borderRadius:"50%", background:cfg.color, display:"inline-block" }} />
      {cfg.label}
    </span>
  );
}

function MethodBadge({ method }) {
  const cfg = METHOD_CFG[method?.toLowerCase()] ?? { color: C.gray, dim: C.grayDim, bord: C.grayBord, icon: "💰" };
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:10, fontWeight:700, padding:"3px 8px", borderRadius:5, background:cfg.dim, border:`1px solid ${cfg.bord}`, color:cfg.color, textTransform:"uppercase", letterSpacing:"0.05em", whiteSpace:"nowrap" }}>
      {method ?? "—"}
    </span>
  );
}

function Avatar({ name, color = C.blue, dim = C.blueDim, bord = C.blueBord, size = 34 }) {
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:dim, border:`1px solid ${bord}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:size*0.32, fontWeight:800, color, flexShrink:0 }}>
      {initials(name)}
    </div>
  );
}

function Sk({ h = 16, w = "100%", br = 6 }) {
  return <div style={{ height:h, width:w, background:C.raised, borderRadius:br, animation:"pulse 1.5s infinite" }} />;
}

// ─── KpiCard ──────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, color, dim, bord, icon }) {
  return (
    <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:"16px", position:"relative", overflow:"hidden", flex:1 }}>
      <div style={{ position:"absolute", bottom:0, left:0, right:0, height:2, background:`linear-gradient(90deg,transparent,${color},transparent)` }} />
      <div style={{ position:"absolute", right:14, top:14, width:32, height:32, borderRadius:9, background:dim, border:`1px solid ${bord}`, display:"flex", alignItems:"center", justifyContent:"center", color }}>
        {icon}
      </div>
      <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.12em", color:C.textTert, fontWeight:700, marginBottom:8 }}>{label}</div>
      <div style={{ fontSize:26, fontWeight:800, lineHeight:1, color, fontVariantNumeric:"tabular-nums", marginBottom:4 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:C.textSec }}>{sub}</div>}
    </div>
  );
}

// ─── FilterChip ───────────────────────────────────────────────────────────────
function FilterChip({ label, active, color, dim, bord, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{ padding:"5px 13px", borderRadius:7, fontSize:12, fontWeight:active?700:500, border:`1px solid ${active ? bord : "transparent"}`, background:active ? dim : "transparent", color:active ? color : C.textSec, cursor:"pointer", transition:"all .15s", whiteSpace:"nowrap" }}
    >
      {label}
    </button>
  );
}

// ─── Proof Modal ──────────────────────────────────────────────────────────────
function ProofModal({ payment, onClose }) {
  if (!payment) return null;
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.82)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999, padding:16 }}>
      <div style={{ width:"100%", maxWidth:520, background:C.surface, border:`1px solid ${C.border}`, borderRadius:16, overflow:"hidden", fontFamily:"-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif" }}>
        {/* header */}
        <div style={{ padding:"14px 18px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:C.greenDim, border:`1px solid ${C.greenBord}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="15" height="15" fill="none" stroke={C.green} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:13, fontWeight:700, color:C.text }}>Payment #{payment.payment_id}</div>
            <div style={{ fontSize:10, color:C.textTert, marginTop:1 }}>Booking #{payment.booking_id}</div>
          </div>
          <button onClick={onClose} style={{ width:28, height:28, borderRadius:7, background:C.raised, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:C.textSec }}>
            <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div style={{ padding:18 }}>
          {/* info grid */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:16 }}>
            {[
              { label:"Customer",   value: payment.customer?.name },
              { label:"Stadium",    value: payment.stadium?.name  },
              { label:"Amount",     value: `$${payment.amount} ${payment.currency}`, color: C.green },
              { label:"Method",     value: payment.payment_method, upper: true },
              { label:"Status",     value: payment.payment_status, upper: true, color: STATUS_CFG[payment.payment_status]?.color },
              { label:"Date",       value: fmtDate(payment.created_at) },
            ].map(r => (
              <div key={r.label} style={{ background:C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:"8px 10px" }}>
                <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.1em", color:C.textTert, fontWeight:700, marginBottom:3 }}>{r.label}</div>
                <div style={{ fontSize:12, fontWeight:700, color: r.color ?? C.text, textTransform: r.upper ? "capitalize" : "none" }}>{r.value ?? "—"}</div>
              </div>
            ))}
          </div>

          {/* proof image */}
          {payment.proof_image ? (
            <div style={{ borderRadius:10, overflow:"hidden", border:`1px solid ${C.border}` }}>
              <img src={`http://localhost:3000/${payment.proof_image}`} alt="Payment proof" style={{ width:"100%", maxHeight:260, objectFit:"cover", display:"block" }} />
            </div>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"24px 0", gap:8, background:C.raised, border:`1px solid ${C.border}`, borderRadius:10 }}>
              <svg width="28" height="28" fill="none" stroke={C.textTert} strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
              <span style={{ fontSize:12, color:C.textTert }}>No proof image submitted</span>
            </div>
          )}

          {payment.rejection_reason && (
            <div style={{ marginTop:12, background:C.redDim, border:`1px solid ${C.redBord}`, borderRadius:8, padding:"9px 12px", fontSize:12, color:C.red }}>
              <span style={{ fontWeight:700 }}>Rejection reason: </span>{payment.rejection_reason}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Payment Row ──────────────────────────────────────────────────────────────
function PaymentRow({ p, isLast, onView }) {
  const [hov, setHov] = useState(false);
  const methodCfg = METHOD_CFG[p.payment_method?.toLowerCase()] ?? { color: C.gray };

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ display:"grid", gridTemplateColumns:"2fr 1.4fr 1fr 1fr 1fr 100px", alignItems:"center", gap:12, padding:"11px 16px", borderBottom: isLast ? "none" : `1px solid ${C.border}`, background: hov ? C.raised : "transparent", transition:"background .12s", cursor:"default" }}
    >
      {/* customer */}
      <div style={{ display:"flex", alignItems:"center", gap:9, minWidth:0 }}>
        <Avatar name={p.customer?.name} color={methodCfg.color} dim={`${methodCfg.color}18`} bord={`${methodCfg.color}30`} />
        <div style={{ minWidth:0 }}>
          <div style={{ fontSize:12, fontWeight:700, color:C.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{p.customer?.name}</div>
          <div style={{ fontSize:10, color:C.textTert, fontFamily:"monospace", marginTop:1 }}>{p.customer?.phone}</div>
        </div>
      </div>

      {/* date */}
      <div>
        <div style={{ fontSize:11, fontWeight:600, color:C.textSec }}>{fmtDate(p.created_at)}</div>
        <div style={{ fontSize:10, color:C.textTert, marginTop:1 }}>{fmtTime(p.created_at)}</div>
      </div>

      {/* amount */}
      <div style={{ fontSize:14, fontWeight:800, color:C.green, fontVariantNumeric:"tabular-nums" }}>
        ${p.amount}
        <span style={{ fontSize:9, color:C.textTert, fontWeight:600, marginLeft:3 }}>{p.currency}</span>
      </div>

      {/* method */}
      <div><MethodBadge method={p.payment_method} /></div>

      {/* status */}
      <div><StatusBadge status={p.payment_status} /></div>

      {/* actions */}
      <div style={{ display:"flex", alignItems:"center", gap:5, justifyContent:"flex-end" }}>
        {p.proof_image && (
          <span style={{ fontSize:9, fontWeight:700, padding:"2px 6px", borderRadius:4, background:C.blueDim, border:`1px solid ${C.blueBord}`, color:C.blue }}>PROOF</span>
        )}
        <button
          onClick={() => onView(p)}
          style={{ width:28, height:28, borderRadius:7, background: hov ? C.blueDim : C.raised, border:`1px solid ${hov ? C.blueBord : C.border}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color: hov ? C.blue : C.textSec, transition:"all .15s" }}
        >
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
        </button>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function PaymentsPage() {
  const user = useSelector(getUserDetails);
  const { data: raw, isLoading } = useGetPaymentsAdminQuery(user?.userid, { skip: !user?.userid });

  const [statusFilter, setStatusFilter]   = useState("all");
  const [methodFilter, setMethodFilter]   = useState("all");
  const [dateRange,    setDateRange]      = useState("all");
  const [search,       setSearch]         = useState("");
  const [searchFocus,  setSearchFocus]    = useState(false);
  const [selected,     setSelected]       = useState(null);
  const [sortDir,      setSortDir]        = useState("desc"); // desc = newest first

  const payments = raw?.data?.payments ?? [];
  const summary  = raw?.data?.summary  ?? {};

  // ── filtered list ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...payments];

    if (statusFilter !== "all")
      list = list.filter(p => p.payment_status === statusFilter);

    if (methodFilter !== "all")
      list = list.filter(p => p.payment_method?.toLowerCase() === methodFilter);

    if (dateRange !== "all")
      list = list.filter(p => inRange(p.created_at, dateRange));

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.customer?.name?.toLowerCase().includes(q) ||
        String(p.payment_id).includes(q) ||
        String(p.booking_id).includes(q) ||
        p.payment_method?.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      const diff = new Date(b.created_at) - new Date(a.created_at);
      return sortDir === "desc" ? diff : -diff;
    });

    return list;
  }, [payments, statusFilter, methodFilter, dateRange, search, sortDir]);

  // ── derived totals ─────────────────────────────────────────────────────────
  const filteredTotal   = useMemo(() => filtered.reduce((s, p) => s + (p.amount ?? 0), 0), [filtered]);
  const methodBreakdown = useMemo(() => {
    const m = {};
    payments.forEach(p => {
      const k = p.payment_method ?? "unknown";
      m[k] = (m[k] ?? 0) + p.amount;
    });
    return m;
  }, [payments]);

  const KPIS = [
    { label:"Total Revenue",    value:`$${summary.total_revenue ?? 0}`,   sub:"all verified payments", color:C.green,  dim:C.greenDim,  bord:C.greenBord,
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label:"Verified Amount",  value:`$${summary.verified_amount ?? 0}`,  sub:`${payments.filter(p=>p.payment_status==="verified").length} payments`, color:C.blue,   dim:C.blueDim,   bord:C.blueBord,
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label:"Pending Amount",   value:`$${summary.pending_amount ?? 0}`,   sub:`${payments.filter(p=>p.payment_status==="pending").length} awaiting`, color:C.amber,  dim:C.amberDim,  bord:C.amberBord,
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label:"Rejected Amount",  value:`$${summary.rejected_amount ?? 0}`,  sub:`${payments.filter(p=>p.payment_status==="rejected").length} rejected`, color:C.red,    dim:C.redDim,    bord:C.redBord,
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
  ];

  return (
    <div style={{ minHeight:"100vh", background:C.page, color:C.text, fontFamily:"-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background:C.surface, borderBottom:`1px solid ${C.border}`, padding:"13px 22px", display:"flex", alignItems:"center", gap:12, position:"sticky", top:0, zIndex:20, flexWrap:"wrap" }}>
        <div style={{ width:30, height:30, borderRadius:8, background:C.raised, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <svg width="14" height="14" fill="none" stroke={C.green} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
        </div>
        <div>
          <div style={{ fontSize:14, fontWeight:800, color:C.text, lineHeight:1.1 }}>Payments</div>
          <div style={{ fontSize:10, color:C.textTert, marginTop:1 }}>Transaction history &amp; verification</div>
        </div>

        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:8 }}>
          {Object.entries(methodBreakdown).map(([method, total]) => {
            const cfg = METHOD_CFG[method] ?? { color:C.gray, dim:C.grayDim, bord:C.grayBord };
            return (
              <div key={method} style={{ display:"flex", alignItems:"center", gap:5, background:cfg.dim, border:`1px solid ${cfg.bord}`, borderRadius:6, padding:"4px 9px" }}>
                <span style={{ fontSize:10, color:cfg.color, fontWeight:700, textTransform:"uppercase" }}>{method}</span>
                <span style={{ fontSize:11, fontWeight:800, color:cfg.color }}>${total}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ maxWidth:1400, margin:"0 auto", padding:"18px 22px", display:"flex", flexDirection:"column", gap:16 }}>

        {/* ── KPI row ── */}
        <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
          {isLoading
            ? [...Array(4)].map((_, i) => <div key={i} style={{ flex:1, minWidth:180 }}><Sk h={90} br={14} /></div>)
            : KPIS.map(k => <KpiCard key={k.label} {...k} />)
          }
        </div>

        {/* ── filter bar ── */}
        <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:12, padding:"12px 14px", display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>

          {/* status filter */}
          <div style={{ display:"flex", background:C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:"4px 5px", gap:2 }}>
            {["all", "verified", "pending", "rejected"].map(s => {
              const cfg = STATUS_CFG[s] ?? { color:C.text, dim:C.raised, bord:C.border };
              return (
                <FilterChip
                  key={s}
                  label={s === "all" ? "All Status" : cfg.label}
                  active={statusFilter === s}
                  color={cfg.color}
                  dim={cfg.dim}
                  bord={cfg.bord}
                  onClick={() => setStatusFilter(s)}
                />
              );
            })}
          </div>

          {/* method filter */}
          <div style={{ display:"flex", background:C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:"4px 5px", gap:2 }}>
            {["all", "card", "cash", "whish", "omt"].map(m => {
              const cfg = METHOD_CFG[m] ?? { color:C.text, dim:C.raised, bord:C.border };
              return (
                <FilterChip
                  key={m}
                  label={m === "all" ? "All Methods" : m.toUpperCase()}
                  active={methodFilter === m}
                  color={cfg.color}
                  dim={cfg.dim}
                  bord={cfg.bord}
                  onClick={() => setMethodFilter(m)}
                />
              );
            })}
          </div>

          {/* date range */}
          <div style={{ display:"flex", background:C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:"4px 5px", gap:2 }}>
            {DATE_RANGES.map(r => (
              <FilterChip
                key={r.key}
                label={r.label}
                active={dateRange === r.key}
                color={C.blue}
                dim={C.blueDim}
                bord={C.blueBord}
                onClick={() => setDateRange(r.key)}
              />
            ))}
          </div>

          {/* search */}
          <div style={{ position:"relative", marginLeft:"auto" }}>
            <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24"
              style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur ={() => setSearchFocus(false)}
              placeholder="Search name, ID, method…"
              style={{ background:C.raised, border:`1px solid ${searchFocus ? C.blue : C.border}`, borderRadius:8, padding:"7px 12px 7px 30px", fontSize:12, color:C.text, outline:"none", width:220, boxSizing:"border-box", transition:"border-color .15s" }}
            />
          </div>
        </div>

        {/* ── table ── */}
        <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, overflow:"hidden" }}>

          {/* table header */}
          <div style={{ display:"grid", gridTemplateColumns:"2fr 1.4fr 1fr 1fr 1fr 100px", gap:12, padding:"10px 16px", borderBottom:`1px solid ${C.border}`, background:C.raised }}>
            {["Customer", "Date", "Amount", "Method", "Status", ""].map((h, i) => (
              <div key={i} style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", color:C.textTert, display:"flex", alignItems:"center", gap:4 }}>
                {h}
                {h === "Date" && (
                  <button
                    onClick={() => setSortDir(d => d === "desc" ? "asc" : "desc")}
                    style={{ background:"none", border:"none", cursor:"pointer", color:C.textTert, display:"flex", alignItems:"center", padding:0 }}
                  >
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

          {/* result count */}
          <div style={{ padding:"8px 16px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:8 }}>
            <span style={{ fontSize:11, color:C.textSec }}>
              <span style={{ color:C.text, fontWeight:700 }}>{filtered.length}</span> payments
            </span>
            {filtered.length > 0 && (
              <>
                <span style={{ fontSize:11, color:C.textTert }}>·</span>
                <span style={{ fontSize:11, color:C.green, fontWeight:700 }}>
                  ${filteredTotal.toFixed(2)} total
                </span>
              </>
            )}
            {(statusFilter !== "all" || methodFilter !== "all" || dateRange !== "all" || search) && (
              <button
                onClick={() => { setStatusFilter("all"); setMethodFilter("all"); setDateRange("all"); setSearch(""); }}
                style={{ marginLeft:"auto", fontSize:11, color:C.red, background:"none", border:"none", cursor:"pointer", fontWeight:600, display:"flex", alignItems:"center", gap:4 }}
              >
                <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                Clear filters
              </button>
            )}
          </div>

          {/* rows */}
          {isLoading ? (
            [...Array(6)].map((_, i) => (
              <div key={i} style={{ display:"grid", gridTemplateColumns:"2fr 1.4fr 1fr 1fr 1fr 100px", gap:12, padding:"12px 16px", borderBottom:`1px solid ${C.border}` }}>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}><Sk h={34} w={34} br={17}/><div style={{ flex:1, display:"flex", flexDirection:"column", gap:5 }}><Sk h={11}/><Sk h={9} w="60%"/></div></div>
                {[...Array(4)].map((_, j) => <Sk key={j} h={16} br={5}/>)}
                <div/>
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"60px 20px", gap:10 }}>
              <div style={{ width:44, height:44, borderRadius:11, background:C.raised, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                <svg width="20" height="20" fill="none" stroke={C.textTert} strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>
              </div>
              <span style={{ fontSize:13, fontWeight:600, color:C.textSec }}>No payments found</span>
              <span style={{ fontSize:11, color:C.textTert }}>Try adjusting your filters</span>
            </div>
          ) : (
            filtered.map((p, i) => (
              <PaymentRow key={p.payment_id} p={p} isLast={i === filtered.length - 1} onView={setSelected} />
            ))
          )}
        </div>

        {/* ── method breakdown bar ── */}
        {!isLoading && payments.length > 0 && (
          <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:"14px 16px" }}>
            <div style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:12 }}>Payment Method Breakdown</div>
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {Object.entries(methodBreakdown).map(([method, total]) => {
                const max  = Math.max(...Object.values(methodBreakdown));
                const pct  = Math.round((total / max) * 100);
                const cfg  = METHOD_CFG[method] ?? { color:C.gray };
                const cnt  = payments.filter(p => p.payment_method === method).length;
                return (
                  <div key={method}>
                    <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
                      <span style={{ width:7, height:7, borderRadius:"50%", background:cfg.color, flexShrink:0 }} />
                      <span style={{ fontSize:11, fontWeight:600, color:C.textSec, textTransform:"uppercase", flex:1 }}>{method}</span>
                      <span style={{ fontSize:11, color:C.textTert }}>{cnt} payment{cnt !== 1 ? "s" : ""}</span>
                      <span style={{ fontSize:12, fontWeight:800, color:cfg.color, fontVariantNumeric:"tabular-nums" }}>${total}</span>
                    </div>
                    <div style={{ height:5, background:C.border, borderRadius:3, overflow:"hidden" }}>
                      <div style={{ height:"100%", width:`${pct}%`, background:cfg.color, borderRadius:3, transition:"width .6s ease" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── detail modal ── */}
      <ProofModal payment={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

export default PaymentsPage;