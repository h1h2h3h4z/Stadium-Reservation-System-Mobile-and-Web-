import { useSelector } from "react-redux";
import { Calendar, momentLocalizer } from "react-big-calendar";
import withDragAndDrop from "react-big-calendar/lib/addons/dragAndDrop";
import moment from "moment";
import { useToast } from "@/Toast/ToastProvider";
import "react-big-calendar/lib/css/react-big-calendar.css";
import "react-big-calendar/lib/addons/dragAndDrop/styles.css";
import { getUserDetails } from "@/features/auth/authSelectors";
import {
  useEditBookTimeMutation,
  useEditBookTimeWithPriceMutation,
  useGetAdminBookingsQuery,
} from "../reservationApi";
import { useEffect, useState, useMemo } from "react";
import BookingDetails from "./bookingDetails";

const localizer = momentLocalizer(moment);
const DnDCalendar = withDragAndDrop.default(Calendar);

// ─── tokens ──────────────────────────────────────────────────────────────────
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
  blue:    "#3b82f6", blueDim:"rgba(59,130,246,0.1)",   blueBord:"rgba(59,130,246,0.22)",
  green:   "#22c55e", greenDim:"rgba(34,197,94,0.1)",   greenBord:"rgba(34,197,94,0.22)",
  amber:   "#f59e0b", amberDim:"rgba(245,158,11,0.1)",  amberBord:"rgba(245,158,11,0.22)",
  red:     "#ef4444", redDim:  "rgba(239,68,68,0.1)",   redBord:  "rgba(239,68,68,0.22)",
  purple:  "#a78bfa", purpleDim:"rgba(167,139,250,0.1)",purpleBord:"rgba(167,139,250,0.22)",
  gray:    "#64748b", grayDim: "rgba(100,116,139,0.1)", grayBord: "rgba(100,116,139,0.22)",
};

const STATUS_MAP = {
  verified:  { color: "#22c55e", dim: "rgba(34,197,94,0.08)",   bord: "rgba(34,197,94,0.25)",   label: "Verified"  },
  pending:   { color: "#3b82f6", dim: "rgba(59,130,246,0.08)",  bord: "rgba(59,130,246,0.25)",  label: "Pending"   },
  expired:   { color: "#64748b", dim: "rgba(100,116,139,0.08)", bord: "rgba(100,116,139,0.25)", label: "Expired"   },
  rejected:  { color: "#ef4444", dim: "rgba(239,68,68,0.08)",   bord: "rgba(239,68,68,0.25)",   label: "Rejected"  },
  cancelled: { color: "#ef4444", dim: "rgba(239,68,68,0.08)",   bord: "rgba(239,68,68,0.25)",   label: "Cancelled" },
};

const FILTERS = [
  { key: "all",      label: "All"      },
  { key: "verified", label: "Verified" },
  { key: "pending",  label: "Pending"  },
  { key: "expired",  label: "Expired"  },
  { key: "rejected", label: "Rejected" },
];

const toMinutes = (d) => { const dt = new Date(d); return dt.getHours() * 60 + dt.getMinutes(); };
const fmt = (d) => new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const fmtDate = (d) => new Date(d).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

// ─── Calendar CSS override ────────────────────────────────────────────────────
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
.rbc-selection{background:rgba(59,130,246,0.08)!important;border:1px solid rgba(59,130,246,.3)!important}
.rbc-agenda-view table{border-color:#1a1d26!important;color:#f1f5f9!important}
.rbc-agenda-view table thead{background:#111318!important;color:#2d3245!important;font-size:10px!important;text-transform:uppercase!important;letter-spacing:.08em!important;font-weight:700!important}
.rbc-agenda-date-cell,.rbc-agenda-time-cell,.rbc-agenda-event-cell{border-color:#1a1d26!important;padding:10px 14px!important;font-size:12px!important}
.rbc-agenda-date-cell{color:#64748b!important;font-weight:600!important}
.rbc-month-row,.rbc-date-cell{border-color:#1a1d26!important}
.rbc-date-cell{color:#64748b!important;font-size:11px!important;padding:4px 8px!important}
.rbc-date-cell.rbc-now{color:#3b82f6!important;font-weight:700!important}
.rbc-now .rbc-button-link{color:#3b82f6!important}
.rbc-day-slot .rbc-time-slot{border-color:#111318!important}
.rbc-addons-dnd-drag-preview{opacity:.7!important}
.rbc-addons-dnd-dragged-event{opacity:.4!important}
.rbc-addons-dnd-resize-ns-anchor,.rbc-addons-dnd-resize-ew-anchor{background:transparent!important}
`;

// ─── ConfirmModal ─────────────────────────────────────────────────────────────
function ConfirmModal({ data, type, onConfirm, onCancel, isLoading }) {
  if (!data) return null;

  const isDrag   = type === "drag";
  const icon     = isDrag
    ? <svg width="16" height="16" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 9l4-4 4 4m0 6l-4 4-4-4"/></svg>
    : <svg width="16" height="16" fill="none" stroke={C.amber} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"/></svg>;

  const accentColor  = isDrag ? C.blue  : C.amber;
  const accentDim    = isDrag ? C.blueDim  : C.amberDim;
  const accentBord   = isDrag ? C.blueBord : C.amberBord;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.78)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}>
      <div style={{ width: 400, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden", fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display',sans-serif" }}>

        {/* accent top strip */}
        <div style={{ height: 3, background: `linear-gradient(90deg, transparent, ${accentColor}, transparent)` }} />

        {/* header */}
        <div style={{ padding: "16px 18px 0", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: accentDim, border: `1px solid ${accentBord}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            {icon}
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: C.text }}>
              {isDrag ? "Confirm reschedule" : "Confirm time resize"}
            </div>
            <div style={{ fontSize: 10, color: C.textTert, marginTop: 2 }}>
              {isDrag ? "New date and time will be saved" : "Duration changed — new price applies"}
            </div>
          </div>
        </div>

        <div style={{ padding: "16px 18px" }}>
          {/* booking chip */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 9, padding: "9px 12px", marginBottom: 14 }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: accentDim, border: `1px solid ${accentBord}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="12" height="12" fill="none" stroke={accentColor} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{data.playerName}</div>
              <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Booking #{data.bookId}</div>
            </div>
          </div>

          {/* time change visual */}
          <div style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, padding: "12px 14px", marginBottom: 14 }}>
            <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, fontWeight: 700, marginBottom: 10 }}>
              {isDrag ? "Rescheduled to" : "New time slot"}
            </div>

            {/* from → to for drag, else just new slot */}
            {isDrag && data.oldStart && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <div style={{ flex: 1, background: C.card, border: `1px solid ${C.border}`, borderRadius: 7, padding: "7px 10px" }}>
                  <div style={{ fontSize: 9, color: C.textTert, marginBottom: 2 }}>From</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.textSec }}>{fmtDate(data.oldStart)}</div>
                  <div style={{ fontSize: 11, color: C.textSec, fontFamily: "monospace" }}>{fmt(data.oldStart)} → {fmt(data.oldEnd)}</div>
                </div>
                <svg width="16" height="16" fill="none" stroke={accentColor} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
                <div style={{ flex: 1, background: accentDim, border: `1px solid ${accentBord}`, borderRadius: 7, padding: "7px 10px" }}>
                  <div style={{ fontSize: 9, color: accentColor, marginBottom: 2, fontWeight: 700 }}>To</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{fmtDate(data.newStart)}</div>
                  <div style={{ fontSize: 11, color: accentColor, fontFamily: "monospace" }}>{fmt(data.newStart)} → {fmt(data.newEnd)}</div>
                </div>
              </div>
            )}

            {!isDrag && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <div style={{ flex: 1, background: C.card, border: `1px solid ${C.border}`, borderRadius: 7, padding: "7px 10px" }}>
                  <div style={{ fontSize: 9, color: C.textTert, marginBottom: 2 }}>Old duration</div>
                  <div style={{ fontSize: 11, color: C.textSec, fontFamily: "monospace" }}>{fmt(data.oldStart)} → {fmt(data.oldEnd)}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: C.textSec }}>
                    {Math.round((toMinutes(data.oldEnd) - toMinutes(data.oldStart)))} min
                  </div>
                </div>
                <svg width="16" height="16" fill="none" stroke={accentColor} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
                <div style={{ flex: 1, background: accentDim, border: `1px solid ${accentBord}`, borderRadius: 7, padding: "7px 10px" }}>
                  <div style={{ fontSize: 9, color: accentColor, marginBottom: 2, fontWeight: 700 }}>New duration</div>
                  <div style={{ fontSize: 11, fontFamily: "monospace", color: accentColor }}>{fmt(data.newStart)} → {fmt(data.newEnd)}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: accentColor }}>
                    {Math.round((toMinutes(data.newEnd) - toMinutes(data.newStart)))} min
                  </div>
                </div>
              </div>
            )}

            {/* price diff (resize only) */}
            {!isDrag && data.total_price != null && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid ${C.border}`, paddingTop: 10, marginTop: 4 }}>
                <span style={{ fontSize: 11, color: C.textSec }}>New price</span>
                <span style={{ fontSize: 20, fontWeight: 800, color: C.green }}>${data.total_price.toFixed(2)}</span>
              </div>
            )}
          </div>

          {/* warning note */}
          <div style={{ display: "flex", alignItems: "flex-start", gap: 8, background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.18)", borderRadius: 8, padding: "9px 11px", marginBottom: 16 }}>
            <svg width="14" height="14" fill="none" stroke={C.amber} strokeWidth="2" viewBox="0 0 24 24" style={{ flexShrink: 0, marginTop: 1 }}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <span style={{ fontSize: 11, color: C.amber, lineHeight: 1.5 }}>
              {isDrag ? "The player will be notified of the schedule change." : "The player's price will update — they may cancel the booking."}
            </span>
          </div>

          {/* actions */}
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={onCancel}
              style={{ flex: 1, padding: "10px", borderRadius: 9, background: C.raised, border: `1px solid ${C.border}`, color: C.textSec, fontSize: 13, fontWeight: 600, cursor: "pointer" }}
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={isLoading}
              style={{ flex: 2, padding: "10px", borderRadius: 9, background: accentDim, border: `1px solid ${accentBord}`, color: accentColor, fontSize: 13, fontWeight: 700, cursor: isLoading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, opacity: isLoading ? 0.7 : 1 }}
            >
              {isLoading
                ? <><svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>Saving…</>
                : <>{isDrag ? "Confirm Reschedule" : "Confirm & Update Price"}</>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── StatChip ─────────────────────────────────────────────────────────────────
function StatChip({ label, value, color }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 1, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 9, padding: "7px 14px", minWidth: 54 }}>
      <span style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, fontWeight: 700 }}>{label}</span>
      <span style={{ fontSize: 18, fontWeight: 800, color, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{value}</span>
    </div>
  );
}

// ─── FilterTab ────────────────────────────────────────────────────────────────
function FilterTab({ f, active, count, onClick }) {
  const cfg = STATUS_MAP[f.key] ?? { color: C.text, dim: C.raised, bord: C.border };
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 7, cursor: "pointer",
        background: active ? cfg.dim : "transparent",
        border: active ? `1px solid ${cfg.bord}` : "1px solid transparent",
        color: active ? cfg.color : C.textSec,
        fontSize: 12, fontWeight: active ? 700 : 500, transition: "all .15s",
      }}
    >
      {f.key !== "all" && <span style={{ width: 6, height: 6, borderRadius: "50%", background: active ? cfg.color : C.textTert, flexShrink: 0, transition: "background .15s" }} />}
      {f.label}
      <span style={{ fontSize: 10, fontWeight: 800, padding: "1px 5px", borderRadius: 4, background: active ? `${cfg.color}20` : C.card, color: active ? cfg.color : C.textTert, border: `1px solid ${C.border}` }}>
        {count}
      </span>
    </button>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function BookingComponent() {
  const user  = useSelector(getUserDetails);
  const toast = useToast();

  const [editBookTime]                                             = useEditBookTimeMutation();
  const [editBookTimeWithPrice, { isLoading: isPriceUpdating }]   = useEditBookTimeWithPriceMutation();
  const { data }                                                   = useGetAdminBookingsQuery(user?.userid, { skip: !user?.userid });

  const [events,          setEvents]          = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [confirmData,     setConfirmData]     = useState(null);   // { type:"drag"|"resize", ...payload }
  const [activeFilter,    setActiveFilter]    = useState("all");
  const [search,          setSearch]          = useState("");
  const [searchFocus,     setSearchFocus]     = useState(false);

  // pending drag state stored while awaiting confirm
  const [pendingDrag, setPendingDrag] = useState(null);

  useEffect(() => {
    if (!data?.data) return;
    setEvents(data.data.map(b => ({
      id:    b.reservation_id,
      title: `${b.user.full_name}`,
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
      list = list.filter(e => e.user?.full_name?.toLowerCase().includes(q) || String(e.reservation_id).includes(q));
    }
    return list;
  }, [events, activeFilter, search]);

  const validateBooking = (event, newStart, newEnd, eventId) => {
    const dayNames = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
    const dayName  = dayNames[new Date(newStart).getDay()];
    const avv = event.stadium?.availability?.find(a => a.day_of_week === dayName);
    const ns = toMinutes(newStart), ne = toMinutes(newEnd);
    if (!avv) return { valid: false, message: "Invalid day — stadium not open" };
    const [oh, om] = avv.open_time.split(":").map(Number);
    const [ch, cm] = avv.close_time.split(":").map(Number);
    if (ns < oh * 60 + om) return { valid: false, message: "Stadium not open at this time" };
    if (ne > ch * 60 + cm) return { valid: false, message: "Stadium closed at this time" };
    const dateStr = newStart.toISOString().split("T")[0];
    const conflict = events.some(el => {
      if (el.id === eventId) return false;
      const rd = el.reservation_details;
      if (rd.date !== dateStr) return false;
      const s = toMinutes(`${rd.date}T${rd.start_time}`), e2 = toMinutes(`${rd.date}T${rd.end_time}`);
      return ns < e2 && ne > s;
    });
    if (conflict) return { valid: false, message: "Time conflict with another booking" };
    return { valid: true };
  };

  // ── DRAG ──────────────────────────────────────────────────────────────────
  const onEventDrop = ({ event, start, end }) => {
    const result = validateBooking(event, start, end, event.id);
    if (!result.valid) { toast.error("Cannot reschedule", result.message, 5000); return; }

    // stash old position so we can revert on cancel
    const oldEvent = events.find(ev => ev.id === event.id);
    setPendingDrag({ event, start, end, oldStart: oldEvent.start, oldEnd: oldEvent.end });

    // optimistic move
    setEvents(prev => prev.map(ev => ev.id === event.id ? { ...ev, start, end } : ev));

    // open confirm modal
    setConfirmData({
      type:       "drag",
      bookId:     event.id,
      playerName: event.user?.full_name,
      oldStart:   oldEvent.start,
      oldEnd:     oldEvent.end,
      newStart:   start,
      newEnd:     end,
    });
  };

  const confirmDrag = async () => {
    const { event, start, end } = pendingDrag;
    try {
      await editBookTime({
        bookId:       event.id,
        newStartTime: start.toTimeString().slice(0, 8),
        newEndTime:   end.toTimeString().slice(0, 8),
        bookDate:     start.toISOString().split("T")[0],
        userid:       event.user.user_id,
      }).unwrap();
      toast.success("Rescheduled", `Booking #${event.id} moved successfully`, 3000);
    } catch (err) {
      toast.error("Error", err?.data?.message ?? "Update failed", 3000);
      // revert
      setEvents(prev => prev.map(ev => ev.id === event.id ? { ...ev, start: pendingDrag.oldStart, end: pendingDrag.oldEnd } : ev));
    }
    setConfirmData(null); setPendingDrag(null);
  };

  const cancelDrag = () => {
    if (pendingDrag) {
      setEvents(prev => prev.map(ev => ev.id === pendingDrag.event.id ? { ...ev, start: pendingDrag.oldStart, end: pendingDrag.oldEnd } : ev));
    }
    setConfirmData(null); setPendingDrag(null);
  };

  // ── RESIZE ────────────────────────────────────────────────────────────────
  const [pendingResize, setPendingResize] = useState(null);

  const onResize = ({ event, start, end }) => {
    const result = validateBooking(event, start, end, event.id);
    if (!result.valid) { toast.error("Cannot resize", result.message, 5000); return; }
    if (toMinutes(end) - toMinutes(start) < 60) { toast.error("Too short", "Booking must be at least 1 hour", 5000); return; }

    const total_price = ((toMinutes(end) - toMinutes(start)) / 60) * event.pricing?.price_per_hour;
    const oldEvent = events.find(ev => ev.id === event.id);

    setPendingResize({ event, start, end, oldStart: oldEvent.start, oldEnd: oldEvent.end });
    setEvents(prev => prev.map(ev => ev.id === event.id ? { ...ev, start, end } : ev));

    setConfirmData({
      type:       "resize",
      bookId:     event.id,
      playerName: event.user?.full_name,
      oldStart:   oldEvent.start,
      oldEnd:     oldEvent.end,
      newStart:   start,
      newEnd:     end,
      total_price,
      userid:     event.user.user_id,
    });
  };

  const confirmResize = async () => {
    try {
      await editBookTimeWithPrice({
        bookId:       confirmData.bookId,
        newStartTime: confirmData.newStart.toTimeString().slice(0, 8),
        newEndTime:   confirmData.newEnd.toTimeString().slice(0, 8),
        userid:       confirmData.userid,
      }).unwrap();
      toast.success("Updated", "Booking time and price updated", 3000);
    } catch (err) {
      toast.error("Error", err?.data?.message ?? "Update failed", 3000);
      if (pendingResize) {
        setEvents(prev => prev.map(ev => ev.id === pendingResize.event.id ? { ...ev, start: pendingResize.oldStart, end: pendingResize.oldEnd } : ev));
      }
    }
    setConfirmData(null); setPendingResize(null);
  };

  const cancelResize = () => {
    if (pendingResize) {
      setEvents(prev => prev.map(ev => ev.id === pendingResize.event.id ? { ...ev, start: pendingResize.oldStart, end: pendingResize.oldEnd } : ev));
    }
    setConfirmData(null); setPendingResize(null);
  };

  const handleConfirm = () => confirmData?.type === "drag" ? confirmDrag()  : confirmResize();
  const handleCancel  = () => confirmData?.type === "drag" ? cancelDrag()   : cancelResize();

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{CAL_CSS}{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>

      {/* ── topbar ── */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "12px 22px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 15, flexWrap: "wrap" }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="14" height="14" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, lineHeight: 1.1 }}>Booking Calendar</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Drag to reschedule · Resize to adjust duration</div>
        </div>

        <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
          {[
            { label: "Total",    value: counts.all,      color: C.text   },
            { label: "Active",   value: counts.verified, color: C.green  },
            { label: "Pending",  value: counts.pending,  color: C.blue   },
            { label: "Expired",  value: counts.expired,  color: C.gray   },
          ].map(s => <StatChip key={s.label} {...s} />)}
        </div>
      </div>

      <div style={{ maxWidth: 1600, margin: "0 auto", padding: "16px 20px" }}>

        {/* ── toolbar ── */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          {/* filter tabs */}
          <div style={{ display: "flex", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "5px 6px", gap: 2, flexWrap: "wrap" }}>
            {FILTERS.map(f => (
              <FilterTab key={f.key} f={f} active={activeFilter === f.key} count={counts[f.key] ?? 0} onClick={() => setActiveFilter(f.key)} />
            ))}
          </div>

          {/* search */}
          <div style={{ position: "relative" }}>
            <svg width="12" height="12" fill="none" stroke={C.textTert} strokeWidth="2" viewBox="0 0 24 24" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur ={() => setSearchFocus(false)}
              placeholder="Search player or ID…"
              style={{ background: C.raised, border: `1px solid ${searchFocus ? C.blue : C.border}`, borderRadius: 8, padding: "7px 12px 7px 30px", fontSize: 12, color: C.text, outline: "none", width: 210, boxSizing: "border-box", transition: "border-color .15s" }}
            />
          </div>

          {/* result count */}
          <div style={{ display: "flex", alignItems: "center", gap: 5, background: C.raised, border: `1px solid ${C.border}`, borderRadius: 7, padding: "6px 11px", fontSize: 11, color: C.textSec }}>
            <span style={{ color: C.text, fontWeight: 700 }}>{filteredEvents.length}</span> shown
          </div>

          {/* legend pills */}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {Object.entries(STATUS_MAP).map(([k, v]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: v.color }} />
                <span style={{ fontSize: 11, color: C.textSec, textTransform: "capitalize" }}>{k}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── calendar ── */}
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 14, overflow: "hidden", padding: "16px" }}>
          <DnDCalendar
            localizer={localizer}
            events={filteredEvents}
            startAccessor="start"
            endAccessor="end"
            defaultView="week"
            views={["month", "week", "day", "agenda"]}
            style={{ height: 680 }}
            onEventResize={onResize}
            onEventDrop={onEventDrop}
            onSelectEvent={e => setSelectedBooking(e)}
            resizable
            eventPropGetter={event => {
              const s   = event.status?.reservation_status ?? "pending";
              const cfg = STATUS_MAP[s] ?? STATUS_MAP.pending;
              return { style: { background: cfg.dim, color: cfg.color, border: `1px solid ${cfg.bord}`, borderRadius: 5, fontSize: 11, fontWeight: 600, padding: "2px 6px" } };
            }}
            draggableAccessor={event => {
              const ps = event.payment?.payment_status;
              const rs = event.status?.reservation_status;
              if (ps === "pending" || ps === "verified") return false;
              if (rs === "expired" || rs === "rejected") return false;
              return true;
            }}
          />
        </div>
      </div>

      {/* ── modals ── */}
      <BookingDetails booking={selectedBooking} onClose={() => setSelectedBooking(null)} />

      {confirmData && (
        <ConfirmModal
          data={confirmData}
          type={confirmData.type}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          isLoading={isPriceUpdating}
        />
      )}
    </div>
  );
}

export default BookingComponent;