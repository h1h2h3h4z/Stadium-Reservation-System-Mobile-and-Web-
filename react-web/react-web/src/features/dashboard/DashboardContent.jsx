import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { getUserDetails } from "../auth/authSelectors";
import { useGetDashboardAdminDataQuery } from "../auth/authApi";
import { useState, useMemo } from "react";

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
  blue:    "#3b82f6", blueDim: "rgba(59,130,246,0.10)", blueBord: "rgba(59,130,246,0.22)",
  green:   "#22c55e", greenDim:"rgba(34,197,94,0.10)",  greenBord:"rgba(34,197,94,0.22)",
  amber:   "#f59e0b", amberDim:"rgba(245,158,11,0.10)", amberBord:"rgba(245,158,11,0.22)",
  red:     "#ef4444", redDim:  "rgba(239,68,68,0.10)",  redBord:  "rgba(239,68,68,0.22)",
  purple:  "#a78bfa", purpleDim:"rgba(167,139,250,0.10)",purpleBord:"rgba(167,139,250,0.22)",
  cyan:    "#22d3ee", cyanDim: "rgba(34,211,238,0.10)", cyanBord: "rgba(34,211,238,0.22)",
  gray:    "#64748b", grayDim: "rgba(100,116,139,0.10)",grayBord: "rgba(100,116,139,0.22)",
};

const STATUS = {
  verified:  { color: C.green,  dim: C.greenDim,  bord: C.greenBord  },
  pending:   { color: C.amber,  dim: C.amberDim,  bord: C.amberBord  },
  expired:   { color: C.gray,   dim: C.grayDim,   bord: C.grayBord   },
  rejected:  { color: C.red,    dim: C.redDim,    bord: C.redBord    },
  cancelled: { color: C.red,    dim: C.redDim,    bord: C.redBord    },
  unpaid:    { color: C.red,    dim: C.redDim,    bord: C.redBord    },
  "playing now":{ color: C.green, dim: C.greenDim, bord: C.greenBord },
};

const NOTIF_TYPE = {
  bookings: { color: C.blue,   dim: C.blueDim,   bord: C.blueBord   },
  payment:  { color: C.green,  dim: C.greenDim,  bord: C.greenBord  },
  review:   { color: C.amber,  dim: C.amberDim,  bord: C.amberBord  },
  system:   { color: C.purple, dim: C.purpleDim, bord: C.purpleBord },
};

const initials = (name = "") =>
  name.split(" ").slice(0, 2).map(w => w[0]?.toUpperCase()).join("") || "?";

const fmtTime = (t = "") => t.slice(0, 5);

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const s = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

// ─── atoms ────────────────────────────────────────────────────────────────────
function StatusBadge({ label }) {
  const k = (label ?? "").toLowerCase();
  const cfg = STATUS[k] ?? { color: C.gray, dim: C.grayDim, bord: C.grayBord };
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:10, fontWeight:700, padding:"2px 8px", borderRadius:5, background:cfg.dim, border:`1px solid ${cfg.bord}`, color:cfg.color, textTransform:"capitalize", letterSpacing:"0.04em" }}>
      <span style={{ width:5, height:5, borderRadius:"50%", background:cfg.color, display:"inline-block" }} />
      {label}
    </span>
  );
}

function NotifTypeBadge({ type }) {
  const cfg = NOTIF_TYPE[type] ?? NOTIF_TYPE.system;
  return (
    <span style={{ fontSize:9, fontWeight:800, padding:"2px 6px", borderRadius:4, background:cfg.dim, border:`1px solid ${cfg.bord}`, color:cfg.color, textTransform:"uppercase", letterSpacing:"0.07em" }}>
      {type}
    </span>
  );
}

function CardShell({ children, onClick, style }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ background:C.surface, border:`1px solid ${hov && onClick ? C.bordHov : C.border}`, borderRadius:14, overflow:"hidden", cursor:onClick?"pointer":"default", transform: hov && onClick ? "translateY(-1px)" : "none", transition:"all .18s", ...style }}
    >
      {children}
    </div>
  );
}

function SectionTitle({ title, action, onAction }) {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
      <span style={{ fontSize:12, fontWeight:700, color:C.text, textTransform:"uppercase", letterSpacing:"0.08em" }}>{title}</span>
      {action && (
        <button onClick={onAction} style={{ fontSize:11, color:C.blue, background:"none", border:"none", cursor:"pointer", fontWeight:600, display:"flex", alignItems:"center", gap:4 }}>
          {action}
          <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
        </button>
      )}
    </div>
  );
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, color, dim, bord, icon, onClick }) {
  const [hov, setHov] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ background:C.surface, border:`1px solid ${hov ? bord : C.border}`, borderRadius:14, padding:"16px", position:"relative", overflow:"hidden", cursor:onClick?"pointer":"default", transition:"all .18s", transform:hov && onClick?"translateY(-1px)":"none" }}
    >
      <div style={{ position:"absolute", bottom:0, left:0, right:0, height:2, background:`linear-gradient(90deg,transparent,${color},transparent)` }} />
      <div style={{ position:"absolute", right:14, top:14, width:32, height:32, borderRadius:9, background:dim, border:`1px solid ${bord}`, display:"flex", alignItems:"center", justifyContent:"center", color }}>
        {icon}
      </div>
      <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.12em", color:C.textTert, fontWeight:700, marginBottom:8 }}>{label}</div>
      <div style={{ fontSize:30, fontWeight:800, lineHeight:1, color, fontVariantNumeric:"tabular-nums", marginBottom:4 }}>{value ?? 0}</div>
      {sub && <div style={{ fontSize:11, color:C.textSec }}>{sub}</div>}
    </div>
  );
}

// ─── Quick Action ──────────────────────────────────────────────────────────────
function QuickAction({ label, icon, color, dim, bord, onClick }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ flex:1, minWidth:120, display:"flex", flexDirection:"column", alignItems:"center", gap:8, padding:"14px 10px", borderRadius:12, background: hov ? dim : C.raised, border:`1px solid ${hov ? bord : C.border}`, cursor:"pointer", transition:"all .15s" }}
    >
      <div style={{ width:36, height:36, borderRadius:9, background:dim, border:`1px solid ${bord}`, display:"flex", alignItems:"center", justifyContent:"center", color }}>
        {icon}
      </div>
      <span style={{ fontSize:11, fontWeight:600, color: hov ? color : C.textSec, textAlign:"center", lineHeight:1.3 }}>{label}</span>
    </button>
  );
}

// ─── Booking Row ──────────────────────────────────────────────────────────────
function BookingRow({ b, isLast }) {
  const [hov, setHov] = useState(false);
  const [start, end] = (b.time || "").split(" - ");
  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 14px", borderBottom: isLast ? "none" : `1px solid ${C.border}`, background: hov ? C.raised : "transparent", transition:"background .12s" }}
    >
      {/* avatar */}
      <div style={{ width:32, height:32, borderRadius:"50%", background:C.blueDim, border:`1px solid ${C.blueBord}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:800, color:C.blue, flexShrink:0 }}>
        {initials(b.customer_name)}
      </div>

      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:12, fontWeight:700, color:C.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{b.customer_name}</div>
        <div style={{ fontSize:10, color:C.textTert, marginTop:1 }}>
          {b.date} · {fmtTime(start)} – {fmtTime(end)}
        </div>
      </div>

      <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:4, flexShrink:0 }}>
        <StatusBadge label={b.status} />
        <span style={{ fontSize:10, color:C.textTert, fontFamily:"monospace" }}>#{b.id}</span>
      </div>
    </div>
  );
}

// ─── Notification Row ─────────────────────────────────────────────────────────
function NotifRow({ n, isLast }) {
  const cfg = NOTIF_TYPE[n.type] ?? NOTIF_TYPE.system;
  return (
    <div style={{ display:"flex", alignItems:"flex-start", gap:9, padding:"9px 14px", borderBottom: isLast ? "none" : `1px solid ${C.border}`, background: !n.is_read ? `${cfg.dim}` : "transparent", position:"relative" }}>
      {!n.is_read && <div style={{ position:"absolute", left:0, top:0, bottom:0, width:2, background:cfg.color, borderRadius:"0 2px 2px 0" }} />}
      <div style={{ width:28, height:28, borderRadius:7, background:cfg.dim, border:`1px solid ${cfg.bord}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, color:cfg.color }}>
        <NotifIcon type={n.type} />
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:2, flexWrap:"wrap" }}>
          <span style={{ fontSize:11, fontWeight:700, color:C.text }}>{n.title}</span>
          <NotifTypeBadge type={n.type} />
          {!n.is_read && <span style={{ width:5, height:5, borderRadius:"50%", background:C.blue, display:"inline-block" }} />}
        </div>
        <p style={{ fontSize:10, color:C.textSec, margin:0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{n.message}</p>
      </div>
    </div>
  );
}

function NotifIcon({ type }) {
  const size = 12;
  if (type === "bookings")
    return <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>;
  if (type === "payment")
    return <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"/></svg>;
  if (type === "review")
    return <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/></svg>;
  return <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>;
}

// ─── Today Schedule ───────────────────────────────────────────────────────────
function TodayCard({ item }) {
  const [start, end] = (item.time || "").split(" - ");
  const isLive = item.status?.toLowerCase() === "playing now";
  return (
    <div style={{ background:C.raised, border:`1px solid ${isLive ? C.greenBord : C.border}`, borderRadius:10, padding:"12px 14px", position:"relative", overflow:"hidden" }}>
      {isLive && <div style={{ position:"absolute", top:0, left:0, right:0, height:2, background:`linear-gradient(90deg,transparent,${C.green},transparent)` }} />}
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
        <div style={{ display:"flex", alignItems:"center", gap:5 }}>
          {isLive && <span style={{ width:7, height:7, borderRadius:"50%", background:C.green, display:"inline-block", boxShadow:`0 0 0 2px ${C.greenDim}` }} />}
          <span style={{ fontSize:11, fontWeight:700, color: isLive ? C.green : C.textSec }}>{item.status}</span>
        </div>
        <span style={{ marginLeft:"auto", fontSize:10, color:C.textTert, fontFamily:"monospace" }}>#{item.booking_id}</span>
      </div>
      <div style={{ fontSize:13, fontWeight:700, color:C.text, marginBottom:4 }}>{item.stadium_name}</div>
      <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, color:C.textSec }}>
        <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        {fmtTime(start)} – {fmtTime(end)}
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function Sk({ h=16, w="100%", br=6 }) {
  return <div style={{ height:h, width:w, background:C.raised, borderRadius:br, animation:"pulse 1.5s infinite" }} />;
}

// ─── Main ─────────────────────────────────────────────────────────────────────
const DashboardContent = () => {
  const navigate = useNavigate();
  const user  = useSelector(getUserDetails);
  
  const { data: raw, isLoading } = useGetDashboardAdminDataQuery(user?.userid, { skip:!user?.userid });

  const d = useMemo(() => {
    const inner = raw?.data?.["0"]?.data ?? raw?.data?.data ?? {};
    return {
      stats:      inner.stats ?? {},
      bookings:   inner.recent_bookings ?? [],
      notifs:     inner.notifications_preview ?? [],
      schedule:   inner.today_schedule ?? [],
    };
  }, [raw]);

  const unread = useMemo(() => d.notifs.filter(n => !n.is_read).length, [d.notifs]);
  const today  = new Date().toLocaleDateString("en-US", { weekday:"long", month:"long", day:"numeric", year:"numeric" });

  const KPIS = [
    { label:"Today's Bookings",    value: d.stats.today_bookings,       sub:"scheduled for today",  color:C.blue,   dim:C.blueDim,   bord:C.blueBord,   nav:"reservations",
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg> },
    { label:"Pending Reservations", value: d.stats.pending_reservations, sub:"awaiting action",       color:C.amber,  dim:C.amberDim,  bord:C.amberBord,  nav:"reservations",
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label:"Revenue Today",        value:`$${d.stats.revenue_today ?? 0}`, sub:"earned today",      color:C.green,  dim:C.greenDim,  bord:C.greenBord,  nav:"reports",
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label:"Total Customers",      value: d.stats.total_customers,      sub:"registered players",   color:C.purple, dim:C.purpleDim, bord:C.purpleBord, nav:"customers",
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg> },
    { label:"Pending Payments",     value: d.stats.pending_payments,     sub:"need verification",    color:C.cyan,   dim:C.cyanDim,   bord:C.cyanBord,   nav:"payments",
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"/></svg> },
    { label:"Unread Notifications",  value: d.stats.unread_notifications, sub:`${unread} new alerts`, color:C.red,    dim:C.redDim,    bord:C.redBord,    nav:"notifications",
      icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg> },
  ];

  const QUICK = [
    { label:"Open Calendar",  color:C.blue,   dim:C.blueDim,   bord:C.blueBord,   path:"bookings",
      icon:<svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg> },
    { label:"View Payments",  color:C.green,  dim:C.greenDim,  bord:C.greenBord,  path:"payments",
      icon:<svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg> },
    { label:"Go to Bookings", color:C.amber,  dim:C.amberDim,  bord:C.amberBord,  path:"reservations",
      icon:<svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg> },
    { label:"Go to Reports",  color:C.purple, dim:C.purpleDim, bord:C.purpleBord, path:"reports",
      icon:<svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg> },
    { label:"Reviews",        color:C.cyan,   dim:C.cyanDim,   bord:C.cyanBord,   path:"reviews",
      icon:<svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/></svg> },
  ];

  return (
    <div style={{ minHeight:"100vh", background:C.page, color:C.text, fontFamily:"-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background:C.surface, borderBottom:`1px solid ${C.border}`, padding:"13px 24px", display:"flex", alignItems:"center", gap:12, position:"sticky", top:0, zIndex:20 }}>
        <div style={{ width:30, height:30, borderRadius:8, background:C.raised, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <svg width="14" height="14" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
        </div>
        <div>
          <div style={{ fontSize:14, fontWeight:800, color:C.text, lineHeight:1.1 }}>Dashboard</div>
          <div style={{ fontSize:10, color:C.textTert, marginTop:1 }}>{today}</div>
        </div>

        {/* live indicator */}
        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:6, background:C.greenDim, border:`1px solid ${C.greenBord}`, borderRadius:6, padding:"4px 10px" }}>
          <span style={{ width:6, height:6, borderRadius:"50%", background:C.green, display:"inline-block", boxShadow:`0 0 0 2px ${C.greenDim}` }} />
          <span style={{ fontSize:11, color:C.green, fontWeight:700 }}>Live</span>
        </div>

        {/* greeting */}
        {user?.name && (
          <div style={{ display:"flex", alignItems:"center", gap:8, background:C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:"6px 12px" }}>
            <div style={{ width:22, height:22, borderRadius:"50%", background:C.blueDim, border:`1px solid ${C.blueBord}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, fontWeight:800, color:C.blue }}>
              {initials(user.name)}
            </div>
            <span style={{ fontSize:12, color:C.textSec, fontWeight:500 }}>{user.name}</span>
          </div>
        )}
      </div>

      <div style={{ maxWidth:1500, margin:"0 auto", padding:"20px 22px", display:"flex", flexDirection:"column", gap:18 }}>

        {/* ── KPI grid ── */}
        <div>
          <SectionTitle title="Overview" />
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))", gap:10 }}>
            {isLoading
              ? [...Array(6)].map((_, i) => <Sk key={i} h={100} br={14} />)
              : KPIS.map(k => (
                  <KpiCard key={k.label} {...k} onClick={k.nav ? () => navigate(k.nav) : undefined} />
                ))
            }
          </div>
        </div>

        {/* ── quick actions ── */}
        <div>
          <SectionTitle title="Quick Actions" />
          <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
            {QUICK.map(q => (
              <QuickAction key={q.label} {...q} onClick={() => navigate(q.path)} />
            ))}
          </div>
        </div>

        {/* ── main content row ── */}
        <div style={{ display:"grid", gridTemplateColumns:"1.5fr 1fr", gap:14 }}>

          {/* recent bookings */}
          <CardShell>
            <div style={{ padding:"14px 14px 0" }}>
              <SectionTitle title="Recent Bookings" action="View all" onAction={() => navigate("reservations")} />
            </div>
            <div>
              {isLoading
                ? [...Array(5)].map((_, i) => (
                    <div key={i} style={{ padding:"10px 14px", borderBottom:`1px solid ${C.border}`, display:"flex", gap:10 }}>
                      <Sk h={32} w={32} br={16} /> <div style={{ flex:1, display:"flex", flexDirection:"column", gap:6 }}><Sk h={12} /><Sk h={10} w="60%" /></div>
                    </div>
                  ))
                : d.bookings.slice(0, 8).map((b, i) => (
                    <BookingRow key={b.id} b={b} isLast={i === Math.min(d.bookings.length, 8) - 1} />
                  ))
              }
            </div>
          </CardShell>

          {/* right column */}
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>

            {/* today schedule */}
            <CardShell>
              <div style={{ padding:"14px 14px 0" }}>
                <SectionTitle title="Today's Schedule" action="Calendar" onAction={() => navigate("bookings")} />
              </div>
              <div style={{ padding:"0 14px 14px" }}>
                {isLoading
                  ? <Sk h={72} br={10} />
                  : d.schedule.length === 0
                    ? (
                      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"20px 0", gap:8 }}>
                        <div style={{ width:36, height:36, borderRadius:9, background:C.raised, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                          <svg width="16" height="16" fill="none" stroke={C.textTert} strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                        </div>
                        <span style={{ fontSize:12, color:C.textTert }}>No bookings today</span>
                      </div>
                    )
                    : d.schedule.map(s => <TodayCard key={s.booking_id} item={s} />)
                }
              </div>
            </CardShell>

            {/* notifications preview */}
            <CardShell style={{ flex:1, display:"flex", flexDirection:"column" }}>
              <div style={{ padding:"14px 14px 0" }}>
                <SectionTitle title="Notifications" action="See all" onAction={() => navigate("notifications")} />
              </div>
              {unread > 0 && (
                <div style={{ margin:"0 14px 10px", display:"flex", alignItems:"center", gap:5, background:C.blueDim, border:`1px solid ${C.blueBord}`, borderRadius:7, padding:"5px 10px" }}>
                  <span style={{ width:6, height:6, borderRadius:"50%", background:C.blue, display:"inline-block" }} />
                  <span style={{ fontSize:11, color:C.blue, fontWeight:700 }}>{unread} unread notifications</span>
                </div>
              )}
              <div style={{ flex:1, overflowY:"auto", maxHeight:320 }}>
                {isLoading
                  ? [...Array(4)].map((_, i) => (
                      <div key={i} style={{ padding:"9px 14px", borderBottom:`1px solid ${C.border}`, display:"flex", gap:9 }}>
                        <Sk h={28} w={28} br={7} />
                        <div style={{ flex:1, display:"flex", flexDirection:"column", gap:5 }}><Sk h={11} /><Sk h={10} w="75%" /></div>
                      </div>
                    ))
                  : d.notifs.slice(0, 10).map((n, i) => (
                      <NotifRow key={n.id} n={n} isLast={i === Math.min(d.notifs.length, 10) - 1} />
                    ))
                }
              </div>
            </CardShell>
          </div>
        </div>

        {/* ── booking status summary bar ── */}
        {!isLoading && d.bookings.length > 0 && (
          <div>
            <SectionTitle title="Booking Status Summary" />
            <CardShell>
              <div style={{ padding:"14px 16px" }}>
                {(() => {
                  const total = d.bookings.length;
                  const groups = d.bookings.reduce((acc, b) => {
                    const k = b.status ?? "unknown";
                    acc[k] = (acc[k] ?? 0) + 1;
                    return acc;
                  }, {});
                  return (
                    <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                      {Object.entries(groups).map(([status, count]) => {
                        const pct = Math.round((count / total) * 100);
                        const cfg = STATUS[status] ?? { color:C.gray, dim:C.grayDim, bord:C.grayBord };
                        return (
                          <div key={status}>
                            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
                              <span style={{ width:7, height:7, borderRadius:"50%", background:cfg.color, flexShrink:0 }} />
                              <span style={{ fontSize:11, fontWeight:600, color:C.textSec, textTransform:"capitalize", flex:1 }}>{status}</span>
                              <span style={{ fontSize:11, fontWeight:800, color:cfg.color, fontVariantNumeric:"tabular-nums" }}>{count}</span>
                              <span style={{ fontSize:10, color:C.textTert, width:34, textAlign:"right" }}>{pct}%</span>
                            </div>
                            <div style={{ height:5, background:C.border, borderRadius:3, overflow:"hidden" }}>
                              <div style={{ height:"100%", width:`${pct}%`, background:cfg.color, borderRadius:3, transition:"width .6s ease" }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </CardShell>
          </div>
        )}

      </div>
    </div>
  );
};

export default DashboardContent;