import { Calendar, momentLocalizer } from "react-big-calendar";
import moment from "moment";
import "react-big-calendar/lib/css/react-big-calendar.css";
import { useGetAllBookingsQuery } from "../reservationApi";
import { useEffect, useState, useMemo } from "react";

const localizer = momentLocalizer(moment);

// ─── tokens ──────────────────────────────────────────────────────────────────
const C = {
  page:     "#07080a",
  surface:  "#0d0e12",
  raised:   "#111318",
  card:     "#12141a",
  border:   "#1a1d26",
  text:     "#f1f5f9",
  textSec:  "#64748b",
  textTert: "#2d3245",
  blue:     "#3b82f6", blueDim: "rgba(59,130,246,0.1)",   blueBord: "rgba(59,130,246,0.22)",
  green:    "#22c55e", greenDim:"rgba(34,197,94,0.1)",    greenBord:"rgba(34,197,94,0.22)",
  amber:    "#f59e0b", amberDim:"rgba(245,158,11,0.1)",   amberBord:"rgba(245,158,11,0.22)",
  red:      "#ef4444", redDim:  "rgba(239,68,68,0.1)",    redBord:  "rgba(239,68,68,0.22)",
  purple:   "#a78bfa", purpleDim:"rgba(167,139,250,0.1)", purpleBord:"rgba(167,139,250,0.22)",
  gray:     "#64748b", grayDim: "rgba(100,116,139,0.1)",  grayBord: "rgba(100,116,139,0.22)",
};

const STATUS_MAP = {
  verified:  { color: "#22c55e", dim: "rgba(34,197,94,0.08)",   bord: "rgba(34,197,94,0.25)"   },
  pending:   { color: "#3b82f6", dim: "rgba(59,130,246,0.08)",  bord: "rgba(59,130,246,0.25)"  },
  expired:   { color: "#64748b", dim: "rgba(100,116,139,0.08)", bord: "rgba(100,116,139,0.25)" },
  rejected:  { color: "#ef4444", dim: "rgba(239,68,68,0.08)",   bord: "rgba(239,68,68,0.25)"   },
  cancelled: { color: "#ef4444", dim: "rgba(239,68,68,0.08)",   bord: "rgba(239,68,68,0.25)"   },
};

const PAY_MAP = {
  verified:      { color: "#22c55e", dim: "rgba(34,197,94,0.08)",   bord: "rgba(34,197,94,0.25)"   },
  pending:       { color: "#f59e0b", dim: "rgba(245,158,11,0.08)",  bord: "rgba(245,158,11,0.25)"  },
  not_submitted: { color: "#64748b", dim: "rgba(100,116,139,0.08)", bord: "rgba(100,116,139,0.25)" },
};

const FILTERS = [
  { key: "all",      label: "All"      },
  { key: "verified", label: "Verified" },
  { key: "pending",  label: "Pending"  },
  { key: "expired",  label: "Expired"  },
  { key: "rejected", label: "Rejected" },
];

// ─── Calendar CSS ─────────────────────────────────────────────────────────────
const CAL_CSS = `
.rbc-calendar,.rbc-time-view,.rbc-month-view{background:#0d0e12!important;color:#f1f5f9!important;border:none!important;border-radius:0!important}
.rbc-header{background:#0d0e12!important;color:#2d3245!important;border-color:#1a1d26!important;padding:10px 0!important;font-size:11px!important;font-weight:700!important;text-transform:uppercase!important;letter-spacing:.1em!important}
.rbc-day-bg,.rbc-time-content,.rbc-time-header,.rbc-time-header-content{background:#0d0e12!important;border-color:#1a1d26!important}
.rbc-today{background:#111318!important}
.rbc-off-range-bg{background:#09090b!important}
.rbc-time-slot{border-color:#1a1d26!important;color:#2d3245!important;font-size:10px!important}
.rbc-label{color:#2d3245!important;font-size:10px!important;font-family:monospace!important}
.rbc-current-time-indicator{background:#3b82f6!important;height:2px!important}
.rbc-toolbar{background:#0d0e12!important;padding:0 0 12px!important;gap:8px!important;flex-wrap:wrap!important;border-bottom:1px solid #1a1d26!important;margin-bottom:0!important}
.rbc-toolbar button{background:#111318!important;color:#64748b!important;border:1px solid #1a1d26!important;border-radius:7px!important;padding:6px 13px!important;font-size:12px!important;font-weight:600!important;cursor:pointer!important;transition:all .15s!important}
.rbc-toolbar button:hover,.rbc-toolbar button.rbc-active{background:#1a1d26!important;color:#f1f5f9!important;border-color:#252836!important}
.rbc-toolbar-label{font-size:15px!important;font-weight:800!important;color:#f1f5f9!important}
.rbc-btn-group{gap:4px!important;display:flex!important}
.rbc-event{border:none!important;border-radius:5px!important;padding:3px 7px!important;font-size:11px!important;font-weight:600!important;box-shadow:none!important;transition:opacity .15s!important}
.rbc-event:hover{opacity:.85!important}
.rbc-event-label{font-size:10px!important;opacity:.75!important}
.rbc-show-more{color:#3b82f6!important;font-size:11px!important;font-weight:600!important;background:transparent!important;border:none!important}
.rbc-slot-selection{background:rgba(59,130,246,0.12)!important}
.rbc-agenda-view table{border-color:#1a1d26!important;color:#f1f5f9!important}
.rbc-agenda-view table thead{background:#111318!important;color:#2d3245!important;font-size:10px!important;text-transform:uppercase!important;letter-spacing:.08em!important;font-weight:700!important}
.rbc-agenda-date-cell,.rbc-agenda-time-cell,.rbc-agenda-event-cell{border-color:#1a1d26!important;padding:10px 14px!important;font-size:12px!important}
.rbc-agenda-date-cell{color:#64748b!important;font-weight:600!important}
.rbc-month-row,.rbc-date-cell{border-color:#1a1d26!important}
.rbc-date-cell{color:#64748b!important;font-size:11px!important;padding:4px 8px!important}
.rbc-date-cell.rbc-now{color:#3b82f6!important;font-weight:700!important}
.rbc-now .rbc-button-link{color:#3b82f6!important}
.rbc-day-slot .rbc-time-slot{border-color:#111318!important}
`;

// ─── StatChip ─────────────────────────────────────────────────────────────────
function StatChip({ label, value, color }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:1, background:C.raised, border:`1px solid ${C.border}`, borderRadius:9, padding:"7px 14px", minWidth:54 }}>
      <span style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.1em", color:C.textTert, fontWeight:700 }}>{label}</span>
      <span style={{ fontSize:18, fontWeight:800, color, fontVariantNumeric:"tabular-nums", lineHeight:1 }}>{value}</span>
    </div>
  );
}

// ─── FilterTab ────────────────────────────────────────────────────────────────
function FilterTab({ f, active, count, onClick }) {
  const cfg = STATUS_MAP[f.key] ?? { color: C.text, dim: C.raised, bord: C.border };
  return (
    <button onClick={onClick} style={{ display:"flex", alignItems:"center", gap:5, padding:"6px 12px", borderRadius:7, cursor:"pointer", background: active ? cfg.dim : "transparent", border: active ? `1px solid ${cfg.bord}` : "1px solid transparent", color: active ? cfg.color : C.textSec, fontSize:12, fontWeight: active ? 700 : 500, transition:"all .15s" }}>
      {f.key !== "all" && <span style={{ width:6, height:6, borderRadius:"50%", background: active ? cfg.color : C.textTert, flexShrink:0 }} />}
      {f.label}
      <span style={{ fontSize:10, fontWeight:800, padding:"1px 5px", borderRadius:4, background: active ? `${cfg.color}20` : C.card, color: active ? cfg.color : C.textTert, border:`1px solid ${C.border}` }}>
        {count}
      </span>
    </button>
  );
}

// ─── StatusBadge ─────────────────────────────────────────────────────────────
function StatusBadge({ status, map }) {
  const k = (status ?? "").toLowerCase();
  const cfg = map[k] ?? { color: C.gray, dim: C.grayDim, bord: C.grayBord };
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:11, fontWeight:700, padding:"3px 9px", borderRadius:5, background:cfg.dim, border:`1px solid ${cfg.bord}`, color:cfg.color, textTransform:"capitalize", letterSpacing:"0.04em" }}>
      <span style={{ width:5, height:5, borderRadius:"50%", background:cfg.color }} />
      {status ?? "—"}
    </span>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name, image, size = 34 }) {
  const txt = (name ?? "").split(" ").slice(0,2).map(w => w[0]?.toUpperCase()).join("");
  if (image) return <img src={`http://localhost:3000/${image}`} style={{ width:size, height:size, borderRadius:"50%", objectFit:"cover", border:`1px solid ${C.border}`, flexShrink:0 }} alt="" />;
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:C.blueDim, border:`1px solid ${C.blueBord}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:size*0.33, fontWeight:800, color:C.blue, flexShrink:0 }}>
      {txt}
    </div>
  );
}

// ─── Detail Modal ─────────────────────────────────────────────────────────────
function BookingDetailModal({ booking, onClose }) {
  if (!booking) return null;

  const rs = booking.status?.reservation_status;
  const ps = booking.payment?.payment_status ?? "not_submitted";

  const Row = ({ label, value, accent }) => (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 0", borderBottom:`1px solid ${C.border}` }}>
      <span style={{ fontSize:11, color:C.textSec }}>{label}</span>
      <span style={{ fontSize:12, fontWeight:600, color: accent ?? C.text }}>{value ?? "—"}</span>
    </div>
  );

  const Section = ({ title, children }) => (
    <div style={{ marginBottom:18 }}>
      <div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", color:C.textTert, marginBottom:8, display:"flex", alignItems:"center", gap:8 }}>
        {title}<div style={{ flex:1, height:1, background:C.border }} />
      </div>
      {children}
    </div>
  );

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.78)", display:"flex", justifyContent:"center", alignItems:"center", zIndex:1000, padding:16 }}>
      <div style={{ width:"100%", maxWidth:580, maxHeight:"92vh", overflowY:"auto", background:C.surface, border:`1px solid ${C.border}`, borderRadius:16, fontFamily:"-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>

        {/* accent strip */}
        <div style={{ height:3, background:`linear-gradient(90deg, transparent, ${STATUS_MAP[rs]?.color ?? C.purple}, transparent)` }} />

        {/* header */}
        <div style={{ padding:"14px 20px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:12, position:"sticky", top:0, background:C.surface, zIndex:5 }}>
          <div style={{ width:34, height:34, borderRadius:9, background:C.raised, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="15" height="15" fill="none" stroke={C.purple} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
          </div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:14, fontWeight:800, color:C.text }}>Booking #{booking.reservation_id}</div>
            <div style={{ fontSize:10, color:C.textTert, marginTop:1 }}>{booking.reservation_details?.date} · {booking.reservation_details?.day_of_week}</div>
          </div>
          <StatusBadge status={rs} map={STATUS_MAP} />
          <button onClick={onClose} style={{ width:28, height:28, borderRadius:7, background:C.raised, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", color:C.textSec, flexShrink:0 }}>
            <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div style={{ padding:"18px 20px 20px" }}>

          {/* customer + stadium */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:18 }}>
            <div style={{ background:C.raised, border:`1px solid ${C.border}`, borderRadius:10, padding:"10px 12px" }}>
              <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.1em", color:C.textTert, fontWeight:700, marginBottom:8 }}>Customer</div>
              <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                <Avatar name={booking.user?.full_name} image={booking.user?.image} size={32} />
                <div style={{ minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight:700, color:C.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{booking.user?.full_name}</div>
                  <div style={{ fontSize:10, color:C.textSec, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{booking.user?.email}</div>
                  <div style={{ fontSize:10, color:C.textTert, fontFamily:"monospace" }}>{booking.user?.phone}</div>
                </div>
              </div>
            </div>
            <div style={{ background:C.raised, border:`1px solid ${C.border}`, borderRadius:10, padding:"10px 12px" }}>
              <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.1em", color:C.textTert, fontWeight:700, marginBottom:8 }}>Stadium</div>
              <div style={{ fontSize:12, fontWeight:700, color:C.text, marginBottom:3 }}>{booking.stadium?.name}</div>
              <div style={{ fontSize:11, color:C.textSec }}>{booking.stadium?.location}</div>
              <div style={{ fontSize:10, color:C.textTert, marginTop:2 }}>Owner #{booking.stadium?.owner_id}</div>
            </div>
          </div>

          {/* reservation grid */}
          <Section title="Reservation">
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:8 }}>
              {[
                { label:"Date",     value: booking.reservation_details?.date },
                { label:"Start",    value: booking.reservation_details?.start_time?.slice(0,5) },
                { label:"End",      value: booking.reservation_details?.end_time?.slice(0,5) },
                { label:"Duration", value: `${booking.reservation_details?.duration_minutes} min` },
                { label:"Players",  value: booking.reservation_details?.players_count },
                { label:"Day",      value: booking.reservation_details?.day_of_week },
              ].map(r => (
                <div key={r.label} style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:8, padding:"7px 10px" }}>
                  <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.09em", color:C.textTert, fontWeight:700, marginBottom:3 }}>{r.label}</div>
                  <div style={{ fontSize:13, fontWeight:700, color:C.text }}>{r.value ?? "—"}</div>
                </div>
              ))}
            </div>
          </Section>

          {/* pricing */}
          <Section title="Pricing">
            <div style={{ background:C.raised, border:`1px solid ${C.border}`, borderRadius:10, padding:"4px 12px 8px" }}>
              <Row label="Price / hour" value={`$${booking.pricing?.price_per_hour}`} />
              <Row label="Total"        value={`$${booking.pricing?.total_price}`} />
              {booking.pricing?.discount > 0 && <Row label="Discount" value={`-$${booking.pricing.discount}`} accent={C.green} />}
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", paddingTop:10 }}>
                <span style={{ fontSize:12, fontWeight:700, color:C.textSec }}>Final</span>
                <span style={{ fontSize:20, fontWeight:800, color:C.green }}>${booking.pricing?.final_price ?? booking.pricing?.total_price}</span>
              </div>
            </div>
          </Section>

          {/* payment */}
          <Section title="Payment">
            <div style={{ display:"flex", gap:10, marginBottom: booking.payment_proof?.image_url ? 10 : 0 }}>
              <div style={{ flex:1, background:C.raised, border:`1px solid ${C.border}`, borderRadius:9, padding:"9px 12px" }}>
                <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.09em", color:C.textTert, fontWeight:700, marginBottom:4 }}>Method</div>
                <div style={{ fontSize:13, fontWeight:700, color:C.text, textTransform:"capitalize" }}>{booking.payment?.payment_method ?? "Not set"}</div>
              </div>
              <div style={{ flex:1, background:C.raised, border:`1px solid ${C.border}`, borderRadius:9, padding:"9px 12px" }}>
                <div style={{ fontSize:9, textTransform:"uppercase", letterSpacing:"0.09em", color:C.textTert, fontWeight:700, marginBottom:4 }}>Status</div>
                <StatusBadge status={ps} map={PAY_MAP} />
              </div>
            </div>
            {booking.payment_proof?.image_url && (
              <div style={{ borderRadius:10, overflow:"hidden", border:`1px solid ${C.border}` }}>
                <img src={booking.payment_proof.image_url} alt="Payment proof" style={{ width:"100%", maxHeight:180, objectFit:"cover", display:"block" }} />
                {booking.payment_proof.message && (
                  <div style={{ padding:"7px 12px", background:C.raised, fontSize:11, color:C.textSec }}>{booking.payment_proof.message}</div>
                )}
              </div>
            )}
          </Section>

          {/* rejection */}
          {rs === "rejected" && booking.status?.rejection_reason && (
            <Section title="Rejection reason">
              <div style={{ background:"rgba(239,68,68,0.07)", border:"1px solid rgba(239,68,68,0.22)", borderRadius:8, padding:"9px 12px", fontSize:12, color:C.red }}>
                {booking.status.rejection_reason}
              </div>
            </Section>
          )}

          {/* meta */}
          <div style={{ display:"flex", justifyContent:"space-between", paddingTop:10, borderTop:`1px solid ${C.border}` }}>
            <span style={{ fontSize:10, color:C.textTert }}>Created: {new Date(booking.meta?.created_at).toLocaleDateString()}</span>
            <span style={{ fontSize:10, color:C.textTert }}>Updated: {new Date(booking.meta?.updated_at).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function SuperAdminBookingsPage() {
  const { data } = useGetAllBookingsQuery();

  const [events,          setEvents]          = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [activeFilter,    setActiveFilter]    = useState("all");
  const [search,          setSearch]          = useState("");
  const [searchFocus,     setSearchFocus]     = useState(false);

  useEffect(() => {
    if (!data?.data) return;
    setEvents(data.data.map(b => ({
      id:    b.reservation_id,
      title: `${b.user.full_name} · ${b.stadium?.name}`,
      start: new Date(`${b.reservation_details.date}T${b.reservation_details.start_time}`),
      end:   new Date(`${b.reservation_details.date}T${b.reservation_details.end_time}`),
      ...b,
    })));
  }, [data]);

  const counts = useMemo(() => {
    const c = { all: events.length };
    Object.keys(STATUS_MAP).forEach(k => { c[k] = 0; });
    events.forEach(e => { const k = e.status?.reservation_status; if (c[k] !== undefined) c[k]++; });
    return c;
  }, [events]);

  const filteredEvents = useMemo(() => {
    let list = events;
    if (activeFilter !== "all") list = list.filter(e => e.status?.reservation_status === activeFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(e =>
        e.user?.full_name?.toLowerCase().includes(q) ||
        e.stadium?.name?.toLowerCase().includes(q) ||
        String(e.reservation_id).includes(q)
      );
    }
    return list;
  }, [events, activeFilter, search]);

  return (
    <div style={{ minHeight:"100vh", background:C.page, color:C.text, fontFamily:"-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{CAL_CSS}</style>

      {/* ── topbar ── */}
      <div style={{ background:C.surface, borderBottom:`1px solid ${C.border}`, padding:"12px 22px", display:"flex", alignItems:"center", gap:12, position:"sticky", top:0, zIndex:15, flexWrap:"wrap" }}>
        <div style={{ width:30, height:30, borderRadius:8, background:C.raised, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
          <svg width="14" height="14" fill="none" stroke={C.purple} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>
        </div>
        <div>
          <div style={{ fontSize:14, fontWeight:800, color:C.text, lineHeight:1.1 }}>All Bookings</div>
          <div style={{ fontSize:10, color:C.textTert, marginTop:1 }}>Super admin · read-only view across all stadiums</div>
        </div>

        <div style={{ marginLeft:"auto", display:"flex", gap:6 }}>
          {[
            { label:"Total",    value: counts.all,      color: C.text  },
            { label:"Verified", value: counts.verified, color: C.green },
            { label:"Pending",  value: counts.pending,  color: C.blue  },
            { label:"Expired",  value: counts.expired,  color: C.gray  },
            { label:"Rejected", value: counts.rejected, color: C.red   },
          ].map(s => <StatChip key={s.label} {...s} />)}
        </div>
      </div>

      <div style={{ maxWidth:1600, margin:"0 auto", padding:"16px 20px" }}>

        {/* ── toolbar ── */}
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14, flexWrap:"wrap" }}>
          <div style={{ display:"flex", background:C.surface, border:`1px solid ${C.border}`, borderRadius:10, padding:"5px 6px", gap:2, flexWrap:"wrap" }}>
            {FILTERS.map(f => (
              <FilterTab key={f.key} f={f} active={activeFilter === f.key} count={counts[f.key] ?? 0} onClick={() => setActiveFilter(f.key)} />
            ))}
          </div>

          <div style={{ position:"relative" }}>
            <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24" style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur ={() => setSearchFocus(false)}
              placeholder="Search player, stadium or ID…"
              style={{ background:C.raised, border:`1px solid ${searchFocus ? C.blue : C.border}`, borderRadius:8, padding:"7px 12px 7px 30px", fontSize:12, color:C.text, outline:"none", width:230, boxSizing:"border-box", transition:"border-color .15s" }}
            />
          </div>

          <div style={{ display:"flex", alignItems:"center", gap:5, background:C.raised, border:`1px solid ${C.border}`, borderRadius:7, padding:"6px 11px", fontSize:11, color:C.textSec }}>
            <span style={{ color:C.text, fontWeight:700 }}>{filteredEvents.length}</span> shown
          </div>

          <div style={{ marginLeft:"auto", display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
            {Object.entries(STATUS_MAP).map(([k, v]) => (
              <div key={k} style={{ display:"flex", alignItems:"center", gap:5 }}>
                <span style={{ width:8, height:8, borderRadius:"50%", background:v.color }} />
                <span style={{ fontSize:11, color:C.textSec, textTransform:"capitalize" }}>{k}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── calendar ── */}
        <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:14, overflow:"hidden", padding:"16px" }}>
          <Calendar
            localizer={localizer}
            events={filteredEvents}
            startAccessor="start"
            endAccessor="end"
            defaultView="week"
            views={["month", "week", "day", "agenda"]}
            style={{ height:680 }}
            onSelectEvent={e => setSelectedBooking(e)}
            eventPropGetter={event => {
              const s   = event.status?.reservation_status ?? "pending";
              const cfg = STATUS_MAP[s] ?? STATUS_MAP.pending;
              return { style: { background:cfg.dim, color:cfg.color, border:`1px solid ${cfg.bord}`, borderRadius:5, fontSize:11, fontWeight:600, padding:"2px 6px" } };
            }}
          />
        </div>
      </div>

      <BookingDetailModal booking={selectedBooking} onClose={() => setSelectedBooking(null)} />
    </div>
  );
}

export default SuperAdminBookingsPage;