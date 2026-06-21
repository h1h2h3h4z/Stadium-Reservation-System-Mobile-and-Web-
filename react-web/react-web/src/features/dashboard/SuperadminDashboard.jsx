import React, { useState, useMemo } from "react";
import { useGetSuperAdminStadiumsQuery } from "../stadium/stadiumApi";

// ─── tokens ───────────────────────────────────────────────────────────────────
const C = {
  page:     "#07080a", surface: "#0d0e12", raised: "#111318", card: "#12141a",
  border:   "#1a1d26", bordHov: "#252836",
  text:     "#f1f5f9", textSec: "#64748b", textTert: "#2d3245",
  blue:     "#3b82f6", blueDim:   "rgba(59,130,246,0.10)",  blueBord:   "rgba(59,130,246,0.22)",
  green:    "#22c55e", greenDim:  "rgba(34,197,94,0.10)",   greenBord:  "rgba(34,197,94,0.22)",
  amber:    "#f59e0b", amberDim:  "rgba(245,158,11,0.10)",  amberBord:  "rgba(245,158,11,0.22)",
  red:      "#ef4444", redDim:    "rgba(239,68,68,0.10)",   redBord:    "rgba(239,68,68,0.22)",
  purple:   "#a78bfa", purpleDim: "rgba(167,139,250,0.10)", purpleBord: "rgba(167,139,250,0.22)",
  cyan:     "#22d3ee", cyanDim:   "rgba(34,211,238,0.10)",  cyanBord:   "rgba(34,211,238,0.22)",
  gray:     "#64748b", grayDim:   "rgba(100,116,139,0.10)", grayBord:   "rgba(100,116,139,0.22)",
};

const FEATURE_ICONS = {
  room: "🚿", grass: "🌿", event_seat: "💺",
  lightbulb: "💡", wifi: "📶", default: "✦",
};
const fi = (icon) => FEATURE_ICONS[icon] || FEATURE_ICONS.default;

const fmtMoney = (v) =>
  isNaN(+v) ? "$0" : "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ratingColor = (r) => +r >= 4.5 ? C.green : +r >= 3 ? C.amber : C.red;

const WEEKDAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

// ─── atoms ────────────────────────────────────────────────────────────────────
function Stars({ rating, size = 11 }) {
  const color = ratingColor(rating);
  return (
    <span style={{ display: "inline-flex", gap: 1 }}>
      {[1,2,3,4,5].map(i => (
        <span key={i} style={{ color: i <= Math.round(+rating) ? C.amber : C.textTert, fontSize: size }}> ★</span>
      ))}
    </span>
  );
}

function StatusBadge({ active }) {
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:10, fontWeight:700, padding:"3px 8px", borderRadius:5, background: active ? C.greenDim : C.redDim, border:`1px solid ${active ? C.greenBord : C.redBord}`, color: active ? C.green : C.red, letterSpacing:"0.04em", whiteSpace:"nowrap" }}>
      <span style={{ width:5, height:5, borderRadius:"50%", background: active ? C.green : C.red, display:"inline-block" }} />
      {active ? "ACTIVE" : "INACTIVE"}
    </span>
  );
}

function Sk({ h = 16, w = "100%", br = 6 }) {
  return <div style={{ height: h, width: w, background: C.raised, borderRadius: br, animation: "pulse 1.5s infinite" }} />;
}

function FilterChip({ label, active, color, dim, bord, onClick }) {
  return (
    <button onClick={onClick} style={{ padding:"5px 13px", borderRadius:7, fontSize:12, fontWeight: active ? 700 : 500, border:`1px solid ${active ? bord : "transparent"}`, background: active ? dim : "transparent", color: active ? color : C.textSec, cursor:"pointer", transition:"all .15s", whiteSpace:"nowrap" }}>
      {label}
    </button>
  );
}

function KpiCard({ label, value, sub, color, dim, bord, icon }) {
  return (
    <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:16, position:"relative", overflow:"hidden", flex:1, minWidth:150 }}>
      <div style={{ position:"absolute", bottom:0, left:0, right:0, height:2, background:`linear-gradient(90deg,transparent,${color},transparent)` }} />
      <div style={{ position:"absolute", right:12, top:12, width:32, height:32, borderRadius:9, background:dim, border:`1px solid ${bord}`, display:"flex", alignItems:"center", justifyContent:"center", color }}>{icon}</div>
      <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.12em", color:C.textTert, fontWeight:700, marginBottom:8 }}>{label}</div>
      <div style={{ fontSize:26, fontWeight:900, lineHeight:1, color, fontVariantNumeric:"tabular-nums", letterSpacing:"-0.02em", marginBottom:4 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:C.textSec }}>{sub}</div>}
    </div>
  );
}

// ─── Stadium Card (Overview) ──────────────────────────────────────────────────
function StadiumCard({ s, totalRevenue, onSelect }) {
  const [hov, setHov] = useState(false);
  const rc = ratingColor(s.rating);
  const rev = +s.revenue || 0;
  const revShare = totalRevenue ? Math.round(rev / totalRevenue * 100) : 0;

  return (
    <div
      onClick={() => onSelect(s)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ background:C.surface, border:`1px solid ${hov ? C.bordHov : C.border}`, borderRadius:16, overflow:"hidden", cursor:"pointer", transition:"border-color .2s,transform .2s,box-shadow .2s", transform: hov ? "translateY(-2px)" : "none", boxShadow: hov ? "0 12px 40px rgba(0,0,0,.4)" : "none" }}
    >
      {/* image strip */}
      <div style={{ position:"relative", height:130, background:C.raised, overflow:"hidden" }}>
        {s.images.length > 0 && (
          <img src={`http://localhost:3000/${s.images[0]}`} alt={s.name} style={{ width:"100%", height:"100%", objectFit:"cover" }} onError={e => { e.target.style.display = "none"; }} />
        )}
        <div style={{ position:"absolute", inset:0, background:"linear-gradient(to top,rgba(7,8,10,.9) 0%,transparent 60%)" }} />
        <div style={{ position:"absolute", top:10, left:10 }}><StatusBadge active={s.is_active} /></div>
        <div style={{ position:"absolute", top:10, right:10, background:"rgba(7,8,10,.8)", border:`1px solid ${rc}40`, borderRadius:6, padding:"3px 8px", display:"flex", alignItems:"center", gap:4 }}>
          <span style={{ fontSize:12 }}>⭐</span>
          <span style={{ fontSize:12, fontWeight:800, color:rc }}>{s.rating}</span>
        </div>
        <div style={{ position:"absolute", bottom:10, left:10, right:10 }}>
          <div style={{ fontSize:14, fontWeight:800, color:"#fff", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{s.name}</div>
          <div style={{ fontSize:10, color:"rgba(255,255,255,.5)", marginTop:2, display:"flex", alignItems:"center", gap:4 }}>
            <svg width="9" height="9" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            {s.location.startsWith("{") ? "GPS Location" : s.location}
          </div>
        </div>
      </div>

      {/* body */}
      <div style={{ padding:14 }}>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:12 }}>
          {[
            { label:"Revenue", val:fmtMoney(s.revenue), color:C.green },
            { label:"Bookings", val:s.totalbookings, color:C.blue },
            { label:"Today", val:s.bookingstoday, color:C.cyan },
          ].map(m => (
            <div key={m.label} style={{ background:C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:8, textAlign:"center" }}>
              <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:3 }}>{m.label}</div>
              <div style={{ fontSize:14, fontWeight:800, color:m.color, fontVariantNumeric:"tabular-nums" }}>{m.val}</div>
            </div>
          ))}
        </div>

        {/* revenue bar */}
        <div style={{ marginBottom:12 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
            <span style={{ fontSize:10, color:C.textTert }}>Revenue share</span>
            <span style={{ fontSize:10, color:C.green, fontWeight:700 }}>{revShare}%</span>
          </div>
          <div style={{ height:4, background:C.border, borderRadius:2, overflow:"hidden" }}>
            <div style={{ height:"100%", width:`${revShare}%`, background:`linear-gradient(90deg,${C.green},${C.cyan})`, borderRadius:2, transition:"width .6s" }} />
          </div>
        </div>

        {/* tags */}
        <div style={{ display:"flex", alignItems:"center", gap:5, flexWrap:"wrap", marginBottom:10 }}>
          {[
            { label:`💰 $${s.price_per_hour}/hr`, color:C.amber, dim:C.amberDim, bord:C.amberBord },
            { label:`👥 Cap. ${s.capacity}`, color:C.purple, dim:C.purpleDim, bord:C.purpleBord },
            { label:`📅 ${s.availability.length}d/wk`, color:C.textSec, dim:C.raised, bord:C.border },
          ].map(t => (
            <span key={t.label} style={{ display:"inline-flex", alignItems:"center", fontSize:10, fontWeight:600, padding:"2px 7px", borderRadius:4, background:t.dim, border:`1px solid ${t.bord}`, color:t.color, whiteSpace:"nowrap" }}>{t.label}</span>
          ))}
        </div>

        {/* features */}
        {s.stadiumfeatures.length > 0 ? (
          <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
            {s.stadiumfeatures.slice(0, 4).map(f => (
              <span key={f.name} style={{ fontSize:14 }} title={f.name}>{fi(f.icon)}</span>
            ))}
            {s.stadiumfeatures.length > 4 && (
              <span style={{ fontSize:10, color:C.textTert, padding:"2px 4px" }}>+{s.stadiumfeatures.length - 4}</span>
            )}
          </div>
        ) : (
          <div style={{ fontSize:11, color:C.textTert }}>No features listed</div>
        )}
      </div>
    </div>
  );
}

// ─── Stadium Row (Table view) ─────────────────────────────────────────────────
function StadiumRow({ s, isLast, onSelect }) {
  const [hov, setHov] = useState(false);
  const rc = ratingColor(s.rating);

  return (
    <div
      onClick={() => onSelect(s)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr 1fr 1fr 80px", alignItems:"center", gap:12, padding:"12px 16px", borderBottom: isLast ? "none" : `1px solid ${C.border}`, background: hov ? C.raised : "transparent", transition:"background .12s", cursor:"pointer" }}
    >
      <div style={{ display:"flex", alignItems:"center", gap:10, minWidth:0 }}>
        <div style={{ width:38, height:38, borderRadius:9, overflow:"hidden", background:C.raised, flexShrink:0, border:`1px solid ${C.border}` }}>
          {s.images.length > 0
            ? <img src={`http://localhost:3000/${s.images[0]}`} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} onError={e => { e.target.parentElement.innerHTML = '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:18px;">🏟</div>'; }} />
            : <div style={{ width:"100%", height:"100%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>🏟</div>
          }
        </div>
        <div style={{ minWidth:0 }}>
          <div style={{ fontSize:13, fontWeight:700, color:C.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{s.name}</div>
          <div style={{ fontSize:10, color:C.textTert, fontFamily:"'DM Mono',monospace", marginTop:1 }}>#{s.id} · ${s.price_per_hour}/hr</div>
        </div>
      </div>
      <div style={{ fontSize:11, color:C.textSec, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
        {s.location.startsWith("{") ? "GPS" : s.location}
      </div>
      <div style={{ fontSize:13, fontWeight:800, color:C.green, fontVariantNumeric:"tabular-nums" }}>{fmtMoney(s.revenue)}</div>
      <div>
        <div style={{ fontSize:12, fontWeight:700, color:C.blue }}>{s.totalbookings}</div>
        <div style={{ fontSize:10, color:C.textTert }}>{s.bookingstoday} today</div>
      </div>
      <div>
        <div style={{ fontSize:13, fontWeight:800, color:rc }}>{s.rating}★</div>
        <Stars rating={s.rating} />
      </div>
      <div><StatusBadge active={s.is_active} /></div>
      <div style={{ display:"flex", justifyContent:"flex-end" }}>
        <div style={{ width:28, height:28, borderRadius:7, background: hov ? C.blueDim : C.raised, border:`1px solid ${hov ? C.blueBord : C.border}`, display:"flex", alignItems:"center", justifyContent:"center", color: hov ? C.blue : C.textSec, transition:"all .15s" }}>
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
        </div>
      </div>
    </div>
  );
}

// ─── Stadium Detail Modal ─────────────────────────────────────────────────────
function StadiumModal({ s, onClose }) {
  if (!s) return null;
  const rc = ratingColor(s.rating);

  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.82)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:999, padding:16 }}>
      <div onClick={e => e.stopPropagation()} style={{ width:"100%", maxWidth:600, maxHeight:"90vh", overflowY:"auto", background:C.surface, border:`1px solid ${C.border}`, borderRadius:18, fontFamily:"-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif" }}>

        {/* images */}
        <div style={{ display:"flex", height:180, gap:2, overflow:"hidden", borderRadius:"18px 18px 0 0" }}>
          {s.images.length === 0
            ? <div style={{ flex:1, background:C.raised, display:"flex", alignItems:"center", justifyContent:"center", fontSize:40 }}>🏟</div>
            : s.images.map((img, i) => (
              <div key={i} style={{ flex:1, overflow:"hidden" }}>
                <img src={`http://localhost:3000/${img}`} alt="" style={{ width:"100%", height:"100%", objectFit:"cover" }} onError={e => { e.target.parentElement.style.background = C.raised; e.target.style.display = "none"; }} />
              </div>
            ))
          }
        </div>

        <div style={{ padding:18 }}>
          {/* header */}
          <div style={{ display:"flex", alignItems:"flex-start", gap:12, marginBottom:16 }}>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:18, fontWeight:900, color:C.text, letterSpacing:"-0.01em" }}>{s.name}</div>
              <div style={{ fontSize:11, color:C.textSec, marginTop:3, display:"flex", alignItems:"center", gap:4 }}>
                <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                {s.location.startsWith("{") ? `${s.latitude}, ${s.longitude}` : s.location}
              </div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:6 }}>
              <StatusBadge active={s.is_active} />
              <div style={{ fontSize:20, fontWeight:900, color:rc }}>{s.rating}★</div>
            </div>
            <button onClick={onClose} style={{ width:30, height:30, borderRadius:8, background:C.raised, border:`1px solid ${C.border}`, color:C.textSec, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", flexShrink:0 }}>
              <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>

          {/* metrics */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8, marginBottom:14 }}>
            {[
              { label:"Revenue", val:fmtMoney(s.revenue), color:C.green },
              { label:"Bookings", val:s.totalbookings, color:C.blue },
              { label:"Today", val:s.bookingstoday, color:C.cyan },
              { label:"Capacity", val:s.capacity, color:C.purple },
            ].map(m => (
              <div key={m.label} style={{ background:C.raised, border:`1px solid ${C.border}`, borderRadius:9, padding:10, textAlign:"center" }}>
                <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:4 }}>{m.label}</div>
                <div style={{ fontSize:16, fontWeight:900, color:m.color }}>{m.val}</div>
              </div>
            ))}
          </div>

          {/* description */}
          {s.description && (
            <div style={{ background:C.raised, border:`1px solid ${C.border}`, borderRadius:9, padding:"10px 12px", fontSize:12, color:C.textSec, lineHeight:1.6, marginBottom:14 }}>
              {s.description}
            </div>
          )}

          {/* tags */}
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
            {[
              { label:`💰 $${s.price_per_hour}/hr`, color:C.amber, dim:C.amberDim, bord:C.amberBord },
              { label:`👥 Capacity ${s.capacity}`, color:C.purple, dim:C.purpleDim, bord:C.purpleBord },
              { label:`📍 ${s.longitude}, ${s.latitude}`, color:C.cyan, dim:C.cyanDim, bord:C.cyanBord },
            ].map(t => (
              <span key={t.label} style={{ display:"inline-flex", alignItems:"center", fontSize:11, fontWeight:600, padding:"4px 10px", borderRadius:5, background:t.dim, border:`1px solid ${t.bord}`, color:t.color }}>{t.label}</span>
            ))}
          </div>

          {/* availability */}
          <div style={{ marginBottom:14 }}>
            <div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:8 }}>Availability</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {s.availability.length > 0 ? s.availability.map(a => (
                <div key={a.day} style={{ background:C.greenDim, border:`1px solid ${C.greenBord}`, borderRadius:7, padding:"5px 10px" }}>
                  <div style={{ fontSize:11, fontWeight:700, color:C.green }}>{a.day}</div>
                  <div style={{ fontSize:10, color:C.textSec, marginTop:1, fontFamily:"'DM Mono',monospace" }}>{a.openTime.slice(0,5)} – {a.closeTime.slice(0,5)}</div>
                </div>
              )) : <span style={{ fontSize:12, color:C.textTert }}>No availability set</span>}
            </div>
          </div>

          {/* features */}
          {s.stadiumfeatures.length > 0 && (
            <div>
              <div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:8 }}>Features</div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {s.stadiumfeatures.map(f => (
                  <span key={f.name} style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:11, fontWeight:600, padding:"4px 10px", borderRadius:5, background:C.raised, border:`1px solid ${C.border}`, color:C.textSec }}>
                    {fi(f.icon)} {f.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function SuperadminDashboard() {
  const { data: raw, isLoading } = useGetSuperAdminStadiumsQuery();
  const stadiums = raw?.data ?? [];

  const [activeTab,     setActiveTab]     = useState("overview");
  const [selected,      setSelected]      = useState(null);
  const [statusFilter,  setStatusFilter]  = useState("all");
  const [search,        setSearch]        = useState("");
  const [searchFocus,   setSearchFocus]   = useState(false);

  // ── derived totals ─────────────────────────────────────────────────────────
  const totalRevenue  = useMemo(() => stadiums.reduce((s, x) => s + (+x.revenue || 0), 0), [stadiums]);
  const totalBookings = useMemo(() => stadiums.reduce((s, x) => s + (+x.totalbookings || 0), 0), [stadiums]);
  const todayBookings = useMemo(() => stadiums.reduce((s, x) => s + (+x.bookingstoday || 0), 0), [stadiums]);
  const activeCount   = useMemo(() => stadiums.filter(x => x.is_active).length, [stadiums]);
  const avgRating     = useMemo(() =>
    stadiums.length ? (stadiums.reduce((s, x) => s + (+x.rating || 0), 0) / stadiums.length).toFixed(1) : "0.0",
    [stadiums]
  );

  const allFeatures = useMemo(() => {
    const m = {};
    stadiums.forEach(s => s.stadiumfeatures.forEach(f => {
      m[f.name] = m[f.name] || { count: 0, icon: f.icon };
      m[f.name].count++;
    }));
    return Object.entries(m).sort((a, b) => b[1].count - a[1].count);
  }, [stadiums]);

  // ── filtered list ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let list = [...stadiums];
    if (statusFilter === "active")   list = list.filter(x => x.is_active);
    if (statusFilter === "inactive") list = list.filter(x => !x.is_active);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(x => x.name.toLowerCase().includes(q) || x.location.toLowerCase().includes(q));
    }
    return list;
  }, [stadiums, statusFilter, search]);

  const maxRev  = useMemo(() => Math.max(...stadiums.map(x => +x.revenue || 0), 1), [stadiums]);
  const maxBook = useMemo(() => Math.max(...stadiums.map(x => +x.totalbookings || 0), 1), [stadiums]);
  const avgRatingColor = ratingColor(avgRating);

  const KPIS = [
    { label:"Total Revenue",   value:fmtMoney(totalRevenue),  sub:"all stadiums combined",   color:C.green,  dim:C.greenDim,  bord:C.greenBord,  icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label:"Total Bookings",  value:totalBookings,           sub:"all-time reservations",   color:C.blue,   dim:C.blueDim,   bord:C.blueBord,   icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg> },
    { label:"Today's Bookings",value:todayBookings,           sub:"reservations today",      color:C.cyan,   dim:C.cyanDim,   bord:C.cyanBord,   icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg> },
    { label:"Avg Rating",      value:`${avgRating}★`,         sub:"across all venues",       color:avgRatingColor, dim:`${avgRatingColor}1a`, bord:`${avgRatingColor}40`, icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" strokeLinejoin="round"/></svg> },
    { label:"Active Venues",   value:`${activeCount}/${stadiums.length}`, sub:"currently operational", color:C.purple, dim:C.purpleDim, bord:C.purpleBord, icon:<svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg> },
  ];

  return (
    <div style={{ minHeight:"100vh", background:C.page, color:C.text, fontFamily:"-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background:C.surface, borderBottom:`1px solid ${C.border}`, padding:"14px 24px", display:"flex", alignItems:"center", gap:12, position:"sticky", top:0, zIndex:30, flexWrap:"wrap" }}>
        <div style={{ width:34, height:34, borderRadius:10, background:`linear-gradient(135deg,${C.cyan}22,${C.blue}22)`, border:`1px solid ${C.cyanBord}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16 }}>🏟</div>
        <div>
          <div style={{ fontSize:15, fontWeight:800, color:C.text, letterSpacing:"-0.01em" }}>SuperAdmin</div>
          <div style={{ fontSize:10, color:C.textTert, marginTop:1, fontFamily:"'DM Mono',monospace" }}>Stadium Management Console</div>
        </div>

        {/* tabs */}
        <div style={{ marginLeft:32, display:"flex", background:C.raised, border:`1px solid ${C.border}`, borderRadius:9, padding:3, gap:2 }}>
          {[["overview","Overview"],["stadiums","Stadiums"],["analytics","Analytics"]].map(([k, l]) => (
            <button key={k} onClick={() => setActiveTab(k)} style={{ padding:"6px 16px", borderRadius:7, border:"none", fontSize:12, fontWeight: activeTab===k ? 700 : 500, background: activeTab===k ? C.blue : "transparent", color: activeTab===k ? "#fff" : C.textSec, cursor:"pointer", transition:"all .15s" }}>{l}</button>
          ))}
        </div>

        <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ background:C.greenDim, border:`1px solid ${C.greenBord}`, borderRadius:6, padding:"4px 10px", display:"flex", alignItems:"center", gap:5 }}>
            <span style={{ width:6, height:6, borderRadius:"50%", background:C.green, display:"inline-block", boxShadow:`0 0 6px ${C.green}` }} />
            <span style={{ fontSize:10, color:C.green, fontWeight:700 }}>{activeCount}/{stadiums.length} Active</span>
          </div>
          <div style={{ background:C.raised, border:`1px solid ${C.border}`, borderRadius:6, padding:"4px 10px" }}>
            <span style={{ fontSize:10, color:C.textSec, fontFamily:"'DM Mono',monospace" }}>{new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</span>
          </div>
        </div>
      </div>

      <div style={{ maxWidth:1400, margin:"0 auto", padding:"20px 24px", display:"flex", flexDirection:"column", gap:18 }}>

        {/* ─────────────── OVERVIEW TAB ─────────────── */}
        {activeTab === "overview" && (
          <>
            {/* KPI row */}
            <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
              {isLoading
                ? [...Array(5)].map((_,i) => <div key={i} style={{ flex:1, minWidth:150 }}><Sk h={90} br={14} /></div>)
                : KPIS.map(k => <KpiCard key={k.label} {...k} />)
              }
            </div>

            {/* Stadium cards */}
            <div style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", color:C.textTert, paddingLeft:2 }}>Venue Overview</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
              {isLoading
                ? [...Array(3)].map((_,i) => <Sk key={i} h={300} br={16} />)
                : stadiums.map(s => <StadiumCard key={s.id} s={s} totalRevenue={totalRevenue} onSelect={setSelected} />)
              }
            </div>

            {/* Bottom row */}
            {!isLoading && stadiums.length > 0 && (
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
                {/* Availability matrix */}
                <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:16 }}>
                  <div style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:14 }}>Availability Matrix</div>
                  {WEEKDAYS.map(day => {
                    const open = stadiums.filter(s => s.availability.some(a => a.day === day));
                    return (
                      <div key={day} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
                        <span style={{ fontSize:11, color:C.textSec, width:70, flexShrink:0 }}>{day.slice(0,3)}</span>
                        <div style={{ flex:1, display:"flex", gap:5 }}>
                          {stadiums.map(s => {
                            const slot = s.availability.find(a => a.day === day);
                            return slot ? (
                              <div key={s.id} title={`${s.name}: ${slot.openTime.slice(0,5)}–${slot.closeTime.slice(0,5)}`} style={{ flex:1, height:22, borderRadius:4, background:C.greenDim, border:`1px solid ${C.greenBord}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                                <span style={{ fontSize:9, color:C.green, fontWeight:700 }}>{slot.openTime.slice(0,5)}</span>
                              </div>
                            ) : (
                              <div key={s.id} style={{ flex:1, height:22, borderRadius:4, background:C.raised, border:`1px solid ${C.border}` }} />
                            );
                          })}
                        </div>
                        <span style={{ fontSize:10, color: open.length ? C.green : C.textTert, fontWeight:700, width:20, textAlign:"right" }}>{open.length}</span>
                      </div>
                    );
                  })}
                  <div style={{ display:"flex", gap:5, marginTop:12, paddingTop:10, borderTop:`1px solid ${C.border}` }}>
                    {stadiums.map(s => <div key={s.id} style={{ flex:1, fontSize:9, color:C.textTert, textAlign:"center", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{s.name}</div>)}
                  </div>
                </div>

                {/* Features breakdown */}
                <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:16 }}>
                  <div style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:14 }}>Features Breakdown</div>
                  {allFeatures.length === 0 ? (
                    <div style={{ textAlign:"center", padding:"30px 0", color:C.textTert, fontSize:12 }}>No features data</div>
                  ) : allFeatures.map(([name, { count, icon }]) => (
                    <div key={name} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
                      <span style={{ fontSize:16, width:24, textAlign:"center" }}>{fi(icon)}</span>
                      <span style={{ fontSize:12, color:C.textSec, flex:1 }}>{name}</span>
                      <div style={{ width:80, height:5, background:C.border, borderRadius:3, overflow:"hidden" }}>
                        <div style={{ height:"100%", width:`${count / stadiums.length * 100}%`, background:C.blue, borderRadius:3 }} />
                      </div>
                      <span style={{ fontSize:11, fontWeight:700, color:C.blue, width:20, textAlign:"right" }}>{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ─────────────── STADIUMS TAB ─────────────── */}
        {activeTab === "stadiums" && (
          <>
            {/* filter bar */}
            <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:12, padding:"12px 14px", display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
              <div style={{ display:"flex", background:C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:"4px 5px", gap:2 }}>
                {[
                  { key:"all",      label:"All Stadiums", color:C.text,  dim:C.raised,    bord:C.border    },
                  { key:"active",   label:"Active",       color:C.green, dim:C.greenDim,  bord:C.greenBord },
                  { key:"inactive", label:"Inactive",     color:C.red,   dim:C.redDim,    bord:C.redBord   },
                ].map(f => (
                  <FilterChip key={f.key} label={f.label} active={statusFilter===f.key} color={f.color} dim={f.dim} bord={f.bord} onClick={() => setStatusFilter(f.key)} />
                ))}
              </div>
              <div style={{ position:"relative", marginLeft:"auto" }}>
                <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24" style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
                </svg>
                <input value={search} onChange={e => setSearch(e.target.value)} onFocus={() => setSearchFocus(true)} onBlur={() => setSearchFocus(false)} placeholder="Search stadiums…" style={{ background:C.raised, border:`1px solid ${searchFocus ? C.blue : C.border}`, borderRadius:8, padding:"7px 12px 7px 30px", fontSize:12, color:C.text, outline:"none", width:220, transition:"border-color .15s" }} />
              </div>
            </div>

            {/* table */}
            <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, overflow:"hidden" }}>
              <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr 1fr 1fr 80px", gap:12, padding:"10px 16px", borderBottom:`1px solid ${C.border}`, background:C.raised }}>
                {["Stadium","Location","Revenue","Bookings","Rating","Status",""].map((h, i) => (
                  <div key={i} style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", color:C.textTert }}>{h}</div>
                ))}
              </div>
              {isLoading ? [...Array(3)].map((_,i) => (
                <div key={i} style={{ display:"grid", gridTemplateColumns:"2fr 1fr 1fr 1fr 1fr 1fr 80px", gap:12, padding:"12px 16px", borderBottom:`1px solid ${C.border}` }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}><Sk h={38} w={38} br={9}/><div style={{ flex:1 }}><Sk h={12}/><Sk h={10} w="60%"/></div></div>
                  {[...Array(5)].map((_,j) => <Sk key={j} h={16} br={5}/>)}
                  <div/>
                </div>
              )) : filtered.length === 0 ? (
                <div style={{ padding:40, textAlign:"center", color:C.textTert, fontSize:13 }}>No stadiums found</div>
              ) : filtered.map((s, i) => (
                <StadiumRow key={s.id} s={s} isLast={i===filtered.length-1} onSelect={setSelected} />
              ))}
            </div>
          </>
        )}

        {/* ─────────────── ANALYTICS TAB ─────────────── */}
        {activeTab === "analytics" && !isLoading && stadiums.length > 0 && (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>

            {/* Revenue bar chart */}
            <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:16 }}>
              <div style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:16 }}>Revenue by Stadium</div>
              {stadiums.map(s => (
                <div key={s.id} style={{ marginBottom:14 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                    <span style={{ fontSize:12, color:C.text, fontWeight:600 }}>{s.name}</span>
                    <span style={{ fontSize:12, color:C.green, fontWeight:800 }}>{fmtMoney(s.revenue)}</span>
                  </div>
                  <div style={{ height:8, background:C.border, borderRadius:4, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${(+s.revenue||0)/maxRev*100}%`, background:`linear-gradient(90deg,${C.green},${C.cyan})`, borderRadius:4, transition:"width .6s" }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Bookings bar chart */}
            <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:16 }}>
              <div style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:16 }}>Bookings by Stadium</div>
              {stadiums.map(s => (
                <div key={s.id} style={{ marginBottom:14 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                    <span style={{ fontSize:12, color:C.text, fontWeight:600 }}>{s.name}</span>
                    <span style={{ fontSize:12, color:C.blue, fontWeight:800 }}>{s.totalbookings} bookings</span>
                  </div>
                  <div style={{ height:8, background:C.border, borderRadius:4, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${(+s.totalbookings||0)/maxBook*100}%`, background:`linear-gradient(90deg,${C.blue},${C.purple})`, borderRadius:4, transition:"width .6s" }} />
                  </div>
                  <div style={{ fontSize:10, color:C.textTert, marginTop:3 }}>{s.bookingstoday} today</div>
                </div>
              ))}
            </div>

            {/* Rating comparison */}
            <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:16 }}>
              <div style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:16 }}>Rating Comparison</div>
              {stadiums.map(s => {
                const rc = ratingColor(s.rating);
                return (
                  <div key={s.id} style={{ marginBottom:14 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", marginBottom:5 }}>
                      <span style={{ fontSize:12, color:C.text, fontWeight:600 }}>{s.name}</span>
                      <span style={{ fontSize:12, color:rc, fontWeight:800 }}>{s.rating}★</span>
                    </div>
                    <div style={{ height:8, background:C.border, borderRadius:4, overflow:"hidden" }}>
                      <div style={{ height:"100%", width:`${+s.rating/5*100}%`, background:rc, borderRadius:4, opacity:.85, transition:"width .6s" }} />
                    </div>
                    <Stars rating={s.rating} />
                  </div>
                );
              })}
            </div>

            {/* Pricing & capacity */}
            <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, padding:16 }}>
              <div style={{ fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert, marginBottom:16 }}>Pricing &amp; Capacity</div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:10, paddingBottom:8, borderBottom:`1px solid ${C.border}` }}>
                {["Stadium","Price/hr","Capacity"].map(h => (
                  <div key={h} style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em", color:C.textTert }}>{h}</div>
                ))}
              </div>
              {stadiums.map(s => (
                <div key={s.id} style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, padding:"8px 0", borderBottom:`1px solid ${C.border}20` }}>
                  <div style={{ fontSize:12, color:C.text, fontWeight:600, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{s.name}</div>
                  <div style={{ fontSize:13, color:C.amber, fontWeight:800 }}>${s.price_per_hour}</div>
                  <div style={{ fontSize:12, color:C.purple, fontWeight:700 }}>👥 {s.capacity}</div>
                </div>
              ))}
              <div style={{ display:"flex", gap:10, marginTop:14, paddingTop:12, borderTop:`1px solid ${C.border}` }}>
                <div style={{ flex:1, background:C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:10, textAlign:"center" }}>
                  <div style={{ fontSize:9, color:C.textTert, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:4 }}>Total Capacity</div>
                  <div style={{ fontSize:20, fontWeight:900, color:C.purple }}>{stadiums.reduce((s,x) => s + (+x.capacity||0), 0)}</div>
                </div>
                <div style={{ flex:1, background:C.raised, border:`1px solid ${C.border}`, borderRadius:8, padding:10, textAlign:"center" }}>
                  <div style={{ fontSize:9, color:C.textTert, textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:4 }}>Avg Price/hr</div>
                  <div style={{ fontSize:20, fontWeight:900, color:C.amber }}>${(stadiums.reduce((s,x) => s+(+x.price_per_hour||0), 0)/stadiums.length).toFixed(2)}</div>
                </div>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* ── detail modal ── */}
      <StadiumModal s={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

export default SuperadminDashboard;