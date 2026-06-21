import { useState } from "react";
import { useApproveBookMutation, useRejectBookMutation } from "../reservationApi";
import { useToast } from "@/Toast/ToastProvider";

const C = {
  page:      "#07080a",
  surface:   "#0d0e12",
  raised:    "#111318",
  border:    "#1a1d26",
  borderHov: "#252836",
  text:      "#f1f5f9",
  textSec:   "#64748b",
  textTert:  "#2d3245",
  blue:      "#3b82f6", blueDim: "rgba(59,130,246,0.12)",  blueBord: "rgba(59,130,246,0.22)",
  green:     "#22c55e", greenDim:"rgba(34,197,94,0.12)",   greenBord:"rgba(34,197,94,0.22)",
  amber:     "#f59e0b", amberDim:"rgba(245,158,11,0.12)",  amberBord:"rgba(245,158,11,0.22)",
  red:       "#ef4444", redDim:  "rgba(239,68,68,0.12)",   redBord:  "rgba(239,68,68,0.22)",
  purple:    "#a78bfa", purpleDim:"rgba(167,139,250,0.12)",purpleBord:"rgba(167,139,250,0.22)",
  gray:      "#64748b", grayDim: "rgba(100,116,139,0.12)", grayBord: "rgba(100,116,139,0.22)",
};

const STATUS_COLOR = {
  verified:  { color: C.green,  dim: C.greenDim,  bord: C.greenBord },
  pending:   { color: C.amber,  dim: C.amberDim,  bord: C.amberBord },
  expired:   { color: C.gray,   dim: C.grayDim,   bord: C.grayBord  },
  rejected:  { color: C.red,    dim: C.redDim,    bord: C.redBord   },
  cancelled: { color: C.red,    dim: C.redDim,    bord: C.redBord   },
};
const PAY_COLOR = {
  verified:      { color: C.green, dim: C.greenDim, bord: C.greenBord },
  pending:       { color: C.amber, dim: C.amberDim, bord: C.amberBord },
  not_submitted: { color: C.gray,  dim: C.grayDim,  bord: C.grayBord  },
};

function StatusBadge({ label, map }) {
  const k = (label ?? "").toLowerCase();
  const cfg = map[k] ?? { color: C.gray, dim: C.grayDim, bord: C.grayBord };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, padding: "3px 9px", borderRadius: 5, background: cfg.dim, border: `1px solid ${cfg.bord}`, color: cfg.color, textTransform: "capitalize", letterSpacing: "0.04em" }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.color, display: "inline-block" }} />
      {label ?? "—"}
    </span>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
        {title}
        <div style={{ flex: 1, height: 1, background: C.border }} />
      </div>
      {children}
    </div>
  );
}

function Row({ label, value, accent }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", borderBottom: `1px solid ${C.border}` }}>
      <span style={{ fontSize: 11, color: C.textSec }}>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 600, color: accent ?? C.text }}>{value ?? "—"}</span>
    </div>
  );
}

function Initials({ name, size = 36 }) {
  const txt = (name ?? "").split(" ").slice(0, 2).map(w => w[0]?.toUpperCase()).join("");
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: C.blueDim, border: `1px solid ${C.blueBord}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.35, fontWeight: 800, color: C.blue, flexShrink: 0 }}>
      {txt}
    </div>
  );
}

function BookingDetails({ booking, onClose }) {
  const toast = useToast();
  const [approveBook, { isLoading: isApproving }] = useApproveBookMutation();
  const [rejectBook,  { isLoading: isRejecting  }] = useRejectBookMutation();
  const [showReject,  setShowReject]  = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  if (!booking) return null;

  const resStatus = booking.status?.reservation_status;
  const payStatus = booking.payment?.payment_status;

  const handleApprove = async () => {
    try {
      await approveBook(booking.reservation_id).unwrap();
      toast.success("Approved", `#${booking.reservation_id} verified.`);
      onClose();
    } catch (err) {
      toast.error("Failed", err?.data?.message ?? "Could not approve.");
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) { toast.error("Required", "Rejection reason is required."); return; }
    try {
      await rejectBook({ bookId: booking.reservation_id, rejection_reason: rejectReason }).unwrap();
      toast.success("Rejected", `#${booking.reservation_id} rejected.`);
      setRejectReason(""); setShowReject(false); onClose();
    } catch (err) {
      toast.error("Failed", err?.data?.message ?? "Could not reject.");
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 999, padding: 16 }}>
      <div style={{ width: "100%", maxWidth: 600, maxHeight: "92vh", overflowY: "auto", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, display: "flex", flexDirection: "column", fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>

        {/* header */}
        <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, background: C.surface, zIndex: 5 }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="16" height="16" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text, lineHeight: 1.1 }}>Booking #{booking.reservation_id}</div>
            <div style={{ fontSize: 10, color: C.textTert, marginTop: 2 }}>{booking.reservation_details?.date} · {booking.reservation_details?.day_of_week}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <StatusBadge label={resStatus} map={STATUS_COLOR} />
            <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: 7, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.textSec }}>
              <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>
        </div>

        <div style={{ padding: "20px 20px 8px" }}>

          {/* customer */}
          <Section title="Customer">
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 8 }}>
              {booking.user?.image
                ? <img src={`http://localhost:3000/${booking.user.image}`} style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover", border: `1px solid ${C.border}` }} alt="" />
                : <Initials name={booking.user?.full_name} />}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{booking.user?.full_name}</div>
                <div style={{ fontSize: 11, color: C.textSec, marginTop: 1 }}>{booking.user?.email}</div>
              </div>
              <span style={{ fontSize: 10, fontFamily: "monospace", color: C.textTert }}>{booking.user?.phone}</span>
            </div>
          </Section>

          {/* reservation */}
          <Section title="Reservation">
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
              {[
                { label: "Date",     value: booking.reservation_details?.date },
                { label: "Day",      value: booking.reservation_details?.day_of_week },
                { label: "Start",    value: booking.reservation_details?.start_time?.slice(0,5) },
                { label: "End",      value: booking.reservation_details?.end_time?.slice(0,5) },
                { label: "Duration", value: `${booking.reservation_details?.duration_minutes} min` },
                { label: "Players",  value: booking.reservation_details?.players_count },
              ].map(r => (
                <div key={r.label} style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 10px" }}>
                  <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textTert, fontWeight: 700, marginBottom: 3 }}>{r.label}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{r.value ?? "—"}</div>
                </div>
              ))}
            </div>
          </Section>

          {/* pricing */}
          <Section title="Pricing">
            <div style={{ background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden" }}>
              <Row label="Price / hour"  value={`$${booking.pricing?.price_per_hour}`} />
              <Row label="Total price"   value={`$${booking.pricing?.total_price}`} />
              <Row label="Discount"      value={`$${booking.pricing?.discount}`} accent={booking.pricing?.discount > 0 ? C.green : undefined} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0 4px" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: C.textSec }}>Final Price</span>
                <span style={{ fontSize: 18, fontWeight: 800, color: C.green }}>${booking.pricing?.final_price ?? booking.pricing?.total_price}</span>
              </div>
            </div>
          </Section>

          {/* payment */}
          <Section title="Payment">
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 10, marginBottom: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 10, color: C.textTert, marginBottom: 3 }}>Method</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.text, textTransform: "capitalize" }}>{booking.payment?.payment_method ?? "Not set"}</div>
              </div>
              <div style={{ width: 1, height: 32, background: C.border }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 10, color: C.textTert, marginBottom: 3 }}>Status</div>
                <StatusBadge label={payStatus ?? "not_submitted"} map={PAY_COLOR} />
              </div>
            </div>

            {booking.payment_proof?.image_url && (
              <div style={{ borderRadius: 10, overflow: "hidden", border: `1px solid ${C.border}`, marginBottom: 8 }}>
                <img src={booking.payment_proof.image_url} alt="Payment proof" style={{ width: "100%", maxHeight: 200, objectFit: "cover", display: "block" }} />
                {booking.payment_proof.message && (
                  <div style={{ padding: "8px 12px", background: C.raised, fontSize: 11, color: C.textSec }}>{booking.payment_proof.message}</div>
                )}
              </div>
            )}
          </Section>

          {/* stadium */}
          <Section title="Stadium">
            <Row label="Name"     value={booking.stadium?.name} />
            <Row label="Location" value={booking.stadium?.location} />
          </Section>

          {/* rejection reason */}
          {resStatus === "rejected" && booking.status?.rejection_reason && (
            <Section title="Rejection reason">
              <div style={{ background: C.redDim, border: `1px solid ${C.redBord}`, borderRadius: 8, padding: "10px 12px", fontSize: 12, color: C.red }}>
                {booking.status.rejection_reason}
              </div>
            </Section>
          )}

          {/* meta */}
          <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0 16px", borderTop: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 10, color: C.textTert }}>Created: {new Date(booking.meta?.created_at).toLocaleDateString()}</span>
            <span style={{ fontSize: 10, color: C.textTert }}>Updated: {new Date(booking.meta?.updated_at).toLocaleDateString()}</span>
          </div>
        </div>

        {/* actions footer */}
        {(resStatus === "pending" || showReject) && (
          <div style={{ padding: "14px 20px", borderTop: `1px solid ${C.border}`, background: C.surface, position: "sticky", bottom: 0 }}>
            {!showReject ? (
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={handleApprove}
                  disabled={isApproving}
                  style={{ flex: 1, padding: "10px", borderRadius: 9, background: C.greenDim, border: `1px solid ${C.greenBord}`, color: C.green, fontSize: 13, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                  {isApproving ? "Approving…" : "Approve"}
                </button>
                <button
                  onClick={() => setShowReject(true)}
                  style={{ flex: 1, padding: "10px", borderRadius: 9, background: C.redDim, border: `1px solid ${C.redBord}`, color: C.red, fontSize: 13, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                  Reject
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <input
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  placeholder="Enter rejection reason…"
                  style={{ width: "100%", background: C.raised, border: `1px solid ${C.border}`, borderRadius: 8, padding: "9px 12px", fontSize: 12, color: C.text, outline: "none", boxSizing: "border-box" }}
                />
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => { setShowReject(false); setRejectReason(""); }} style={{ flex: 1, padding: "9px", borderRadius: 8, background: C.raised, border: `1px solid ${C.border}`, color: C.textSec, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                  <button onClick={handleReject} disabled={isRejecting} style={{ flex: 2, padding: "9px", borderRadius: 8, background: C.redDim, border: `1px solid ${C.redBord}`, color: C.red, fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
                    {isRejecting ? "Rejecting…" : "Confirm Reject"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default BookingDetails;