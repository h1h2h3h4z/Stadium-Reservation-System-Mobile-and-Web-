import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSelector } from "react-redux";
import {
  Calendar, Clock, Users, CreditCard, MapPin, User,
  CheckCircle2, XCircle, Eye, ChevronRight, X,
  Receipt, Image as ImageIcon, AlertTriangle, Loader2,
  Hash, Phone, Mail, Building2, DollarSign, Tag,
  ShieldCheck, ShieldX, ZoomIn,
} from "lucide-react";
import { useApproveBookMutation, useGetAdminBookingsQuery, useRejectBookMutation } from "../reservationApi";
import { getUserDetails } from "@/features/auth/authSelectors";
import localStorageServices from "@/services/localStorageServices";
import { useToast } from "@/Toast/ToastProvider";
/* ── Design tokens ── */
const C = {
  bg:     "#070a0f",
  card:   "#0b0f18",
  card2:  "#0f1520",
  border: "rgba(255,255,255,0.07)",
  green:  "#16c75a",
  blue:   "#0ea5e9",
  red:    "#ef4444",
  amber:  "#f59e0b",
  purple: "#a78bfa",
  muted:  "#3d5166",
  text:   "#dde8f5",
  font:   "'Geist Variable', sans-serif",
};

/* ── Status config ── */
const STATUS = {
  verified: { color: C.green,  bg: "rgba(22,199,90,0.1)",   border: "rgba(22,199,90,0.22)",  icon: CheckCircle2,  label: "Verified"  },
  pending:  { color: C.amber,  bg: "rgba(245,158,11,0.1)",  border: "rgba(245,158,11,0.22)", icon: Clock,         label: "Pending"   },
  rejected: { color: C.red,    bg: "rgba(239,68,68,0.1)",   border: "rgba(239,68,68,0.22)",  icon: XCircle,       label: "Rejected"  },
  failed:   { color: C.red,    bg: "rgba(239,68,68,0.1)",   border: "rgba(239,68,68,0.22)",  icon: XCircle,       label: "Failed"    },
  approved: { color: C.blue,   bg: "rgba(14,165,233,0.1)",  border: "rgba(14,165,233,0.22)", icon: CheckCircle2,  label: "Approved"  },
  not_submitted: { color: C.muted, bg: "rgba(61,81,102,0.15)", border: "rgba(61,81,102,0.3)", icon: AlertTriangle, label: "Not Submitted" },
};
const getStatus = (key) => STATUS[key] || STATUS.pending;

/* ──────────── Reusable atoms ──────────── */

function Badge({ status }) {
  const s = getStatus(status);
  const Icon = s.icon;
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "4px 10px", borderRadius: 20,
      background: s.bg, border: `1px solid ${s.border}`,
      fontSize: 11, fontWeight: 600, fontFamily: C.font,
      color: s.color, letterSpacing: "0.04em", textTransform: "capitalize",
      flexShrink: 0,
    }}>
      <div style={{
        width: 5, height: 5, borderRadius: "50%", background: s.color,
        boxShadow: `0 0 6px ${s.color}`,
      }} />
      {s.label}
    </div>
  );
}

function InfoRow({ icon: Icon, label, value, accent }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 9 }}>
      <div style={{
        width: 28, height: 28, borderRadius: 7, flexShrink: 0,
        background: accent ? `${accent}15` : "rgba(255,255,255,0.04)",
        border: `1px solid ${accent ? `${accent}22` : C.border}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        marginTop: 1,
      }}>
        <Icon size={12} style={{ color: accent || C.muted }} />
      </div>
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: C.font }}>{label}</p>
        <p style={{ margin: "2px 0 0", fontSize: 13, color: C.text, fontWeight: 500, fontFamily: C.font, wordBreak: "break-word" }}>{value || "—"}</p>
      </div>
    </div>
  );
}

/* Action button */
function ActionBtn({ icon: Icon, label, onClick, variant = "ghost", disabled, loading }) {
  const variants = {
    ghost:   { bg: "rgba(255,255,255,0.03)", border: C.border, color: C.muted, hBg: "rgba(255,255,255,0.07)", hColor: C.text },
    green:   { bg: "rgba(22,199,90,0.08)",  border: "rgba(22,199,90,0.2)",  color: C.green,  hBg: "rgba(22,199,90,0.14)",  hColor: C.green },
    red:     { bg: "rgba(239,68,68,0.07)",  border: "rgba(239,68,68,0.2)",  color: "#7a2020", hBg: "rgba(239,68,68,0.13)",  hColor: C.red   },
    blue:    { bg: "rgba(14,165,233,0.08)", border: "rgba(14,165,233,0.2)", color: C.blue,   hBg: "rgba(14,165,233,0.14)", hColor: C.blue  },
    purple:  { bg: "rgba(167,139,250,0.08)",border: "rgba(167,139,250,0.2)",color: C.purple, hBg: "rgba(167,139,250,0.14)",hColor: C.purple},
  };
  const v = variants[variant];
  const [hov, setHov] = useState(false);

  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "flex", alignItems: "center", gap: 6,
        padding: "8px 13px", borderRadius: 8, border: `1px solid ${v.border}`,
        background: hov ? v.hBg : v.bg,
        color: hov ? v.hColor : v.color,
        cursor: disabled || loading ? "not-allowed" : "pointer",
        opacity: disabled ? 0.45 : 1,
        fontFamily: C.font, fontSize: 12, fontWeight: 600,
        transition: "all 0.16s ease",
      }}
    >
      {loading
        ? <Loader2 size={12} style={{ animation: "spin 1s linear infinite" }} />
        : <Icon size={12} strokeWidth={2.2} />}
      {label}
    </button>
  );
}

/* ──────────── MODAL SHELL ──────────── */
function Modal({ onClose, children, wide }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: "rgba(0,0,0,0.78)", backdropFilter: "blur(8px)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
        overflowY: "auto",
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 8 }}
        transition={{ type: "spring", stiffness: 360, damping: 30 }}
        onClick={e => e.stopPropagation()}
        style={{
          width: "100%", maxWidth: wide ? 640 : 480,
          background: C.card, borderRadius: 18,
          border: `1px solid ${C.border}`,
          boxShadow: "0 40px 100px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.03) inset",
          overflow: "hidden", position: "relative",
        }}
      >
        {/* top accent */}
        <div style={{ height: 2, background: "linear-gradient(90deg, #16c75a, #0ea5e9 60%, transparent)" }} />
        {/* close */}
        <button onClick={onClose} style={{
          position: "absolute", top: 14, right: 14,
          width: 30, height: 30, borderRadius: 8,
          background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`,
          cursor: "pointer", color: C.muted,
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.15s",
          zIndex: 2,
        }}
          onMouseEnter={e => { e.currentTarget.style.color = C.text; e.currentTarget.style.background = "rgba(255,255,255,0.09)"; }}
          onMouseLeave={e => { e.currentTarget.style.color = C.muted; e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
        >
          <X size={14} />
        </button>
        {children}
      </motion.div>
    </motion.div>
  );
}

/* ──────────── DETAIL MODAL ──────────── */
function DetailModal({ r, onClose }) {
  return (
    <Modal onClose={onClose} wide>
      {/* header */}
      <div style={{
        padding: "20px 24px 16px",
        borderBottom: `1px solid ${C.border}`,
        display: "flex", alignItems: "flex-start", gap: 12,
      }}>
        <div style={{
          width: 42, height: 42, borderRadius: 11, flexShrink: 0,
          background: "rgba(22,199,90,0.1)", border: "1px solid rgba(22,199,90,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Hash size={18} style={{ color: C.green }} />
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: C.text, fontFamily: C.font, letterSpacing: "-0.02em" }}>
            Reservation #{r.reservation_id}
          </h2>
          <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
            <Badge status={r.status.reservation_status} />
            <Badge status={r.payment.payment_status} />
          </div>
        </div>
      </div>

      <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 20 }}>
        {/* User + Stadium */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{
            padding: "14px 16px", borderRadius: 12,
            background: C.card2, border: `1px solid ${C.border}`,
          }}>
            <p style={{ margin: "0 0 12px", fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.09em", fontFamily: C.font }}>User</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <InfoRow icon={User}  label="Name"  value={r.user.full_name}  accent={C.blue} />
              <InfoRow icon={Phone} label="Phone" value={r.user.phone}      accent={C.blue} />
              <InfoRow icon={Mail}  label="Email" value={r.user.email}      accent={C.blue} />
            </div>
          </div>

          <div style={{
            padding: "14px 16px", borderRadius: 12,
            background: C.card2, border: `1px solid ${C.border}`,
          }}>
            <p style={{ margin: "0 0 12px", fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.09em", fontFamily: C.font }}>Stadium</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <InfoRow icon={Building2} label="Name"     value={r.stadium.name}     accent={C.green} />
              <InfoRow icon={MapPin}    label="Location" value={r.stadium.location}  accent={C.green} />
            </div>
          </div>
        </div>

        {/* Booking details */}
        <div style={{
          padding: "14px 16px", borderRadius: 12,
          background: C.card2, border: `1px solid ${C.border}`,
        }}>
          <p style={{ margin: "0 0 12px", fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.09em", fontFamily: C.font }}>Booking Details</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 12 }}>
            <InfoRow icon={Calendar} label="Date"      value={r.reservation_details.date}                                              accent={C.purple} />
            <InfoRow icon={Clock}    label="Time"      value={`${r.reservation_details.start_time?.slice(0,5)} → ${r.reservation_details.end_time?.slice(0,5)}`} accent={C.purple} />
            <InfoRow icon={Clock}    label="Duration"  value={`${r.reservation_details.duration_minutes} mins`}                        accent={C.purple} />
            <InfoRow icon={Users}    label="Players"   value={r.reservation_details.players_count}                                      accent={C.purple} />
          </div>
        </div>

        {/* Pricing */}
        <div style={{
          padding: "14px 16px", borderRadius: 12,
          background: "rgba(22,199,90,0.04)", border: "1px solid rgba(22,199,90,0.12)",
        }}>
          <p style={{ margin: "0 0 12px", fontSize: 11, color: C.green, textTransform: "uppercase", letterSpacing: "0.09em", fontFamily: C.font }}>Pricing</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12 }}>
            <InfoRow icon={DollarSign} label="Per Hour"   value={`$${r.pricing.price_per_hour}`} accent={C.green} />
            <InfoRow icon={Receipt}    label="Total"      value={`$${r.pricing.total_price}`}    accent={C.green} />
            <InfoRow icon={Tag}        label="Discount"   value={`$${r.pricing.discount}`}       accent={C.amber} />
            <InfoRow icon={DollarSign} label="Final Price" value={`$${r.pricing.final_price} ${r.pricing.currency}`} accent={C.green} />
          </div>
        </div>

        {/* Rejection reason */}
        {r.status.rejection_reason && r.status.reservation_status === "rejected" && (
          <div style={{
            padding: "12px 16px", borderRadius: 10,
            background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)",
            display: "flex", gap: 10, alignItems: "flex-start",
          }}>
            <AlertTriangle size={14} style={{ color: C.red, flexShrink: 0, marginTop: 2 }} />
            <div>
              <p style={{ margin: 0, fontSize: 11, color: C.red, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: C.font }}>Rejection Reason</p>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#fca5a5", fontFamily: C.font }}>{r.status.rejection_reason}</p>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

/* ──────────── PAYMENT PROOF MODAL ──────────── */
function PaymentModal({ r, onClose, onVerify, onReject, verifying, rejecting }) {
  const [zoomed, setZoomed] = useState(false);
  const IMG_HOST = localStorageServices.getApiHost();
  const proof    = r.payment_proof;
  const proofStatus = getStatus(proof?.status || "not_submitted");

  return (
    <Modal onClose={onClose} wide>
      <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10, flexShrink: 0,
            background: "rgba(14,165,233,0.1)", border: "1px solid rgba(14,165,233,0.2)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <CreditCard size={16} style={{ color: C.blue }} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: C.text, fontFamily: C.font, letterSpacing: "-0.02em" }}>
              Payment Review
            </h2>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: C.muted, fontFamily: C.font }}>
              Reservation #{r.reservation_id} · {r.user.full_name}
            </p>
          </div>
        </div>
      </div>

      <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Payment summary */}
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10,
        }}>
          {[
            { label: "Method",         value: r.payment.payment_method,  icon: CreditCard, color: C.blue   },
            { label: "Payment Status", value: r.payment.payment_status,  icon: ShieldCheck,color: C.green  },
            { label: "Amount",         value: `$${r.pricing.final_price}`,icon: DollarSign, color: C.green  },
            { label: "Proof Status",   value: proof?.status || "N/A",    icon: ImageIcon,  color: C.purple },
          ].map(item => (
            <div key={item.label} style={{
              padding: "12px 14px", borderRadius: 10,
              background: C.card2, border: `1px solid ${C.border}`,
              display: "flex", alignItems: "center", gap: 10,
            }}>
              <div style={{
                width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                background: `${item.color}12`, border: `1px solid ${item.color}22`,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <item.icon size={13} style={{ color: item.color }} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: C.font }}>{item.label}</p>
                <p style={{ margin: "2px 0 0", fontSize: 13, fontWeight: 600, color: C.text, fontFamily: C.font, textTransform: "capitalize" }}>{item.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Proof message */}
        {proof?.message && (
          <div style={{
            padding: "12px 14px", borderRadius: 10,
            background: "rgba(167,139,250,0.06)", border: "1px solid rgba(167,139,250,0.18)",
          }}>
            <p style={{ margin: "0 0 4px", fontSize: 10, color: C.purple, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: C.font }}>User Message</p>
            <p style={{ margin: 0, fontSize: 13, color: C.text, fontFamily: C.font, lineHeight: 1.5 }}>{proof.message}</p>
          </div>
        )}

        {/* Proof image */}
        {proof?.image_url ? (
          <div>
            <p style={{ margin: "0 0 8px", fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: C.font }}>
              Payment Proof Image
            </p>
            <div
              style={{
                position: "relative", borderRadius: 12, overflow: "hidden",
                border: `1px solid ${C.border}`, cursor: "zoom-in",
                background: "rgba(255,255,255,0.02)",
              }}
              onClick={() => setZoomed(true)}
            >
              <img
                src={IMG_HOST + proof.image_url}
                alt="Payment proof"
                style={{ width: "100%", maxHeight: 260, objectFit: "contain", display: "block" }}
              />
              <div style={{
                position: "absolute", inset: 0,
                background: "rgba(0,0,0,0)", display: "flex",
                alignItems: "center", justifyContent: "center",
                transition: "background 0.2s",
              }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(0,0,0,0.35)"}
                onMouseLeave={e => e.currentTarget.style.background = "rgba(0,0,0,0)"}
              >
                <ZoomIn size={28} style={{ color: "rgba(255,255,255,0.6)", pointerEvents: "none" }} />
              </div>
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 10, color: C.muted, fontFamily: C.font, textAlign: "center" }}>
              Click image to zoom
            </p>
          </div>
        ) : (
          <div style={{
            padding: "24px", borderRadius: 12, textAlign: "center",
            background: "rgba(255,255,255,0.02)", border: `2px dashed ${C.border}`,
          }}>
            <ImageIcon size={28} style={{ color: C.muted, marginBottom: 8 }} />
            <p style={{ margin: 0, fontSize: 13, color: C.muted, fontFamily: C.font }}>No proof image submitted</p>
          </div>
        )}

        {/* Reviewed at */}
        {proof?.reviewed_at && (
          <p style={{ margin: 0, fontSize: 11, color: C.muted, fontFamily: C.font, textAlign: "right" }}>
            Last reviewed: {new Date(proof.reviewed_at).toLocaleString()}
          </p>
        )}

        {/* Action buttons */}
        <div style={{
          display: "flex", gap: 10, paddingTop: 4,
          borderTop: `1px solid ${C.border}`,
        }}>
          <button
            onClick={onVerify}
            disabled={verifying || rejecting}
            style={{
              flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              padding: "12px", borderRadius: 10, border: "none",
              background: verifying ? "rgba(22,199,90,0.4)" : "linear-gradient(135deg, #16c75a, #12a84c)",
              color: "#021a0a", cursor: verifying ? "not-allowed" : "pointer",
              fontFamily: C.font, fontSize: 13, fontWeight: 700,
              boxShadow: verifying ? "none" : "0 4px 18px rgba(22,199,90,0.28)",
              transition: "all 0.18s",
            }}
          >
            {verifying
              ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Verifying…</>
              : <><ShieldCheck size={14} /> Verify Payment</>}
          </button>
          <button
            onClick={onReject}
            disabled={verifying || rejecting}
            style={{
              flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              padding: "12px", borderRadius: 10, border: "1px solid rgba(239,68,68,0.3)",
              background: "rgba(239,68,68,0.08)",
              color: rejecting ? C.red : "#7a2020", cursor: rejecting ? "not-allowed" : "pointer",
              fontFamily: C.font, fontSize: 13, fontWeight: 700,
              transition: "all 0.18s",
            }}
            onMouseEnter={e => { if (!rejecting) e.currentTarget.style.color = C.red; }}
            onMouseLeave={e => { if (!rejecting) e.currentTarget.style.color = "#7a2020"; }}
          >
            {rejecting
              ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Rejecting…</>
              : <><ShieldX size={14} /> Reject Payment</>}
          </button>
        </div>
      </div>

      {/* Zoomed image lightbox */}
      <AnimatePresence>
        {zoomed && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setZoomed(false)}
            style={{
              position: "fixed", inset: 0, zIndex: 400,
              background: "rgba(0,0,0,0.92)", backdropFilter: "blur(4px)",
              display: "flex", alignItems: "center", justifyContent: "center", padding: 24,
              cursor: "zoom-out",
            }}
          >
            <motion.img
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              src={IMG_HOST + proof.image_url}
              alt="Payment proof (zoomed)"
              style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: 12, objectFit: "contain" }}
              onClick={e => e.stopPropagation()}
            />
            <button onClick={() => setZoomed(false)} style={{
              position: "absolute", top: 16, right: 16,
              width: 36, height: 36, borderRadius: 10,
              background: "rgba(255,255,255,0.1)", border: `1px solid ${C.border}`,
              cursor: "pointer", color: C.text,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  );
}

/* ──────────── REJECT MODAL ──────────── */
function RejectModal({ onClose, onConfirm, isLoading }) {
  const [reason, setReason] = useState("");
  const [focused, setFocused] = useState(false);

  return (
    <Modal onClose={onClose}>
      <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.22)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <XCircle size={17} style={{ color: C.red }} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: C.text, fontFamily: C.font }}>Reject Reservation</h2>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: C.muted, fontFamily: C.font }}>Provide a reason for the player</p>
          </div>
        </div>
      </div>

      <div style={{ padding: "20px 24px" }}>
        <label style={{
          display: "block", fontSize: 11, fontWeight: 600, color: C.muted,
          textTransform: "uppercase", letterSpacing: "0.09em", marginBottom: 8,
          fontFamily: C.font,
        }}>
          Rejection Reason <span style={{ color: C.red }}>*</span>
        </label>
        <textarea
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="e.g. Slot already taken by another booking…"
          rows={4}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width: "100%", padding: "12px 14px", borderRadius: 10,
            border: `1px solid ${focused ? C.red : C.border}`,
            background: focused ? "rgba(239,68,68,0.04)" : "rgba(255,255,255,0.02)",
            color: C.text, fontFamily: C.font, fontSize: 13, resize: "vertical",
            outline: "none", boxSizing: "border-box",
            boxShadow: focused ? "0 0 0 3px rgba(239,68,68,0.08)" : "none",
            transition: "all 0.18s",
          }}
        />
        <p style={{ margin: "6px 0 0", fontSize: 11, color: C.muted, fontFamily: C.font }}>
          This message will be visible to the user in their booking history.
        </p>

        <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
          <button onClick={onClose} style={{
            flex: 1, padding: "11px", borderRadius: 9, cursor: "pointer",
            background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`,
            color: C.muted, fontFamily: C.font, fontSize: 13, fontWeight: 500, transition: "all 0.15s",
          }}
            onMouseEnter={e => e.currentTarget.style.color = C.text}
            onMouseLeave={e => e.currentTarget.style.color = C.muted}
          >
            Cancel
          </button>
          <button
            onClick={() => reason.trim() && onConfirm(reason)}
            disabled={!reason.trim() || isLoading}
            style={{
              flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              padding: "11px", borderRadius: 9, border: "none",
              background: !reason.trim() || isLoading ? "rgba(239,68,68,0.3)" : "linear-gradient(135deg, #ef4444, #dc2626)",
              color: "white", cursor: !reason.trim() || isLoading ? "not-allowed" : "pointer",
              fontFamily: C.font, fontSize: 13, fontWeight: 700,
              boxShadow: reason.trim() && !isLoading ? "0 4px 16px rgba(239,68,68,0.28)" : "none",
              transition: "all 0.18s",
            }}
          >
            {isLoading
              ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Rejecting…</>
              : <><XCircle size={14} /> Confirm Reject</>}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* ──────────── RESERVATION CARD ──────────── */
function ReservationCard({ r, index, onView, onPayment, onApprove, onReject, approvingId, rejectingId }) {
  const [hov, setHov] = useState(false);
  const approving = approvingId === r.reservation_id;
  const rejecting = rejectingId === r.reservation_id;
  const resStatus = getStatus(r.status.reservation_status);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.3, ease: "easeOut" }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: C.card, borderRadius: 14,
        border: `1px solid ${hov ? "rgba(255,255,255,0.1)" : C.border}`,
        overflow: "hidden",
        boxShadow: hov ? "0 8px 32px rgba(0,0,0,0.3)" : "0 2px 8px rgba(0,0,0,0.2)",
        transition: "all 0.22s ease",
      }}
    >
      {/* Left accent by status */}
      <div style={{
        height: 2,
        background: `linear-gradient(90deg, ${resStatus.color}, transparent)`,
      }} />

      <div style={{ padding: "16px 18px" }}>
        {/* ── Header row ── */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 10, flexShrink: 0,
              background: `${resStatus.color}12`,
              border: `1px solid ${resStatus.color}22`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Hash size={16} style={{ color: resStatus.color }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: C.text, fontFamily: C.font, letterSpacing: "-0.02em" }}>
                #{r.reservation_id}
              </p>
              <p style={{ margin: "2px 0 0", fontSize: 11, color: C.muted, fontFamily: C.font }}>
                {r.reservation_details.day_of_week} · {r.reservation_details.date}
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
            <Badge status={r.status.reservation_status} />
            <Badge status={r.payment.payment_status} />
          </div>
        </div>

        {/* ── Content grid ── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
          {/* User */}
          <div>
            <p style={{ margin: "0 0 6px", fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: "0.09em", fontFamily: C.font }}>User</p>
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              <div style={{
                width: 26, height: 26, borderRadius: "50%", flexShrink: 0,
                background: "rgba(14,165,233,0.12)", border: "1px solid rgba(14,165,233,0.2)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <User size={11} style={{ color: C.blue }} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: C.text, fontFamily: C.font }}>{r.user.full_name}</p>
                <p style={{ margin: 0, fontSize: 11, color: C.muted, fontFamily: C.font }}>{r.user.phone}</p>
              </div>
            </div>
          </div>

          {/* Time */}
          <div>
            <p style={{ margin: "0 0 6px", fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: "0.09em", fontFamily: C.font }}>Time</p>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Clock size={12} style={{ color: C.purple, flexShrink: 0 }} />
              <div>
                <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: C.text, fontFamily: C.font }}>
                  {r.reservation_details.start_time?.slice(0,5)} → {r.reservation_details.end_time?.slice(0,5)}
                </p>
                <p style={{ margin: 0, fontSize: 11, color: C.muted, fontFamily: C.font }}>{r.reservation_details.duration_minutes} min</p>
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div>
            <p style={{ margin: "0 0 6px", fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: "0.09em", fontFamily: C.font }}>Total</p>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <DollarSign size={12} style={{ color: C.green, flexShrink: 0 }} />
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 800, color: C.green, fontFamily: C.font, letterSpacing: "-0.02em" }}>
                  ${r.pricing.final_price}
                  <span style={{ fontSize: 11, fontWeight: 400, color: C.muted, marginLeft: 4 }}>{r.pricing.currency}</span>
                </p>
                {r.pricing.discount > 0 && (
                  <p style={{ margin: 0, fontSize: 10, color: C.amber, fontFamily: C.font }}>
                    -{r.pricing.discount} discount
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Payment proof indicator */}
        {r.payment_proof?.image_url && (
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6,
            padding: "4px 10px", borderRadius: 6, marginBottom: 12,
            background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.18)",
          }}>
            <ImageIcon size={10} style={{ color: C.purple }} />
            <span style={{ fontSize: 10, color: C.purple, fontFamily: C.font, fontWeight: 600, letterSpacing: "0.06em" }}>
              PROOF ATTACHED
            </span>
          </div>
        )}

        {/* ── Actions ── */}
        <div style={{
          display: "flex", gap: 8, paddingTop: 12,
          borderTop: `1px solid ${C.border}`, flexWrap: "wrap",
        }}>
          <ActionBtn icon={CheckCircle2} label="Approve" variant="green"  onClick={() => onApprove(r)} loading={approving} />
          <ActionBtn icon={XCircle}      label="Reject"  variant="red"    onClick={() => onReject(r.reservation_id)} loading={rejecting} />
          <ActionBtn icon={Eye}          label="Details" variant="blue"   onClick={() => onView(r)} />
          <ActionBtn icon={Receipt}      label="Payment" variant="purple" onClick={() => onPayment(r)} />

          {/* Chevron right for details hint */}
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center" }}>
            <ChevronRight size={14} style={{ color: C.muted, opacity: hov ? 0.8 : 0.3, transition: "opacity 0.2s" }} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ══════════════════════ MAIN ══════════════════════ */
function ReservationComponent() {
  const user  = useSelector(getUserDetails);
  const toast = useToast();
  const { data, isLoading, error } = useGetAdminBookingsQuery(user?.userid);

  const [approveBook, { isLoading: isApproving }] = useApproveBookMutation();
  const [rejectBook,  { isLoading: isRejecting  }] = useRejectBookMutation();

  const [selectedView,    setSelectedView]    = useState(null);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [rejectTarget,    setRejectTarget]    = useState(null); // reservation_id
  const [approvingId,     setApprovingId]     = useState(null);
  const [rejectingId,     setRejectingId]     = useState(null);

  /* ── Approve ── */
  const handleApprove = async (r) => {
    setApprovingId(r.reservation_id);
    try {
      await approveBook(r.reservation_id).unwrap();
      toast.success("Reservation approved", `#${r.reservation_id} for ${r.user.full_name} has been verified.`);
    } catch (err) {
      toast.error("Approval failed", err?.data?.message || "Could not approve reservation.");
    } finally {
      setApprovingId(null);
    }
  };

  /* ── Reject ── */
  const handleReject = async (reason) => {
    try {
      await rejectBook({ bookId: rejectTarget, rejection_reason: reason }).unwrap();
      toast.success("Reservation rejected", `#${rejectTarget} has been rejected.`);
      setRejectTarget(null);
    } catch (err) {
      toast.error("Rejection failed", err?.data?.message || "Could not reject reservation.");
    }
  };

  /* ── Payment verify / reject (stubs — wire to your own mutations) ── */
  const handleVerifyPayment = () => {
    toast.success("Payment verified", `Payment for #${selectedPayment?.reservation_id} confirmed.`);
    setSelectedPayment(null);
  };
  const handleRejectPayment = () => {
    toast.error("Payment rejected", `Payment for #${selectedPayment?.reservation_id} has been rejected.`);
    setSelectedPayment(null);
  };

  /* ── states ── */
  if (isLoading) return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 40, color: C.muted, fontFamily: C.font, fontSize: 13 }}>
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
        <Loader2 size={16} style={{ color: C.green }} />
      </motion.div>
      Loading reservations…
    </div>
  );

  if (error) return (
    <div style={{
      padding: "14px 18px", borderRadius: 10, display: "flex", gap: 10, alignItems: "center",
      background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)",
      color: "#fca5a5", fontFamily: C.font, fontSize: 13,
    }}>
      <AlertTriangle size={14} style={{ color: C.red, flexShrink: 0 }} />
      Failed to load reservations.
    </div>
  );

  const reservations = data?.data || [];

  return (
    <>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        style={{ fontFamily: C.font, color: C.text }}
      >
        {/* ── Page header ── */}
        <div style={{ marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: "-0.03em", color: C.text }}>
              Reservations
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: C.muted }}>
              {reservations.length} reservation{reservations.length !== 1 ? "s" : ""} found
            </p>
          </div>

          {/* Status summary pills */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {["verified", "pending", "rejected"].map(st => {
              const count = reservations.filter(r => r.status.reservation_status === st).length;
              if (!count) return null;
              const s = getStatus(st);
              return (
                <div key={st} style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "5px 12px", borderRadius: 20,
                  background: s.bg, border: `1px solid ${s.border}`,
                  fontSize: 12, fontWeight: 600, color: s.color, fontFamily: C.font,
                }}>
                  <span style={{
                    width: 18, height: 18, borderRadius: "50%",
                    background: `${s.color}22`, display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 11,
                  }}>{count}</span>
                  {st}
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Cards ── */}
        {reservations.length === 0 ? (
          <div style={{
            padding: 60, textAlign: "center", borderRadius: 14,
            background: C.card, border: `1px solid ${C.border}`,
          }}>
            <Calendar size={36} style={{ color: C.muted, marginBottom: 12 }} />
            <p style={{ margin: 0, fontSize: 14, color: C.muted, fontFamily: C.font }}>No reservations yet.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {reservations.map((r, i) => (
              <ReservationCard
                key={r.reservation_id}
                r={r}
                index={i}
                onView={setSelectedView}
                onPayment={setSelectedPayment}
                onApprove={handleApprove}
                onReject={setRejectTarget}
                approvingId={approvingId}
                rejectingId={rejectingId}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* ── MODALS ── */}
      <AnimatePresence>
        {selectedView    && <DetailModal  r={selectedView}    onClose={() => setSelectedView(null)} />}
        {selectedPayment && <PaymentModal r={selectedPayment} onClose={() => setSelectedPayment(null)}
                              onVerify={handleVerifyPayment} onReject={handleRejectPayment}
                              verifying={false} rejecting={false} />}
        {rejectTarget    && <RejectModal  onClose={() => setRejectTarget(null)}
                              onConfirm={handleReject} isLoading={isRejecting} />}
      </AnimatePresence>
    </>
  );
}

export default ReservationComponent;