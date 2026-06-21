import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Star,
  DollarSign,
  CalendarDays,
  Users,
  TrendingUp,
  Edit2,
  ExternalLink,
  Power,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Clock,
  Sparkles,
  Percent,
  Tag,
  Plus,
} from "lucide-react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
  useActiveDeactiveStadiumMutation,
  useGetAdminStadiumQuery,
  useDeleteDiscountMutation,
} from "./stadiumApi";
import { getUserDetails } from "../auth/authSelectors";
import { useToast } from "@/Toast/ToastProvider";
import StadiumAvailabilityEditor from "./StadiumAvailabilityEditor";
import EditFeatures from "./editFeatures";
import localStorageServices from "@/services/localStorageServices";

const C = {
  bg: "#070a0f",
  card: "#0b0f18",
  card2: "#0f1520",
  border: "rgba(255,255,255,0.07)",
  green: "#16c75a",
  muted: "#3d5166",
  text: "#dde8f5",
  font: "'Geist Variable', sans-serif",
};

// ─── discount palette ─────────────────────────────────────────────────────────
const DISC_PALETTES = [
  { accent: "#16c75a", dim: "rgba(22,199,90,0.08)",   bord: "rgba(22,199,90,0.20)"  },
  { accent: "#3b82f6", dim: "rgba(59,130,246,0.08)",  bord: "rgba(59,130,246,0.20)" },
  { accent: "#a78bfa", dim: "rgba(167,139,250,0.08)", bord: "rgba(167,139,250,0.20)"},
  { accent: "#f59e0b", dim: "rgba(245,158,11,0.08)",  bord: "rgba(245,158,11,0.20)" },
  { accent: "#22d3ee", dim: "rgba(34,211,238,0.08)",  bord: "rgba(34,211,238,0.20)" },
];
const getPalette = (i) => DISC_PALETTES[i % DISC_PALETTES.length];

/* ── Confirm dialog ── */
function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.7)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
        style={{ background: "#0b0f18", borderRadius: 16, border: `1px solid ${C.border}`, padding: "24px 28px", maxWidth: 360, width: "100%", boxShadow: "0 24px 60px rgba(0,0,0,0.6)", fontFamily: C.font }}
      >
        <p style={{ margin: "0 0 20px", fontSize: 15, color: C.text, lineHeight: 1.6 }}>{message}</p>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onCancel} style={{ flex: 1, padding: "10px", borderRadius: 9, background: "rgba(255,255,255,0.05)", border: `1px solid ${C.border}`, color: C.muted, cursor: "pointer", fontFamily: C.font, fontSize: 13, fontWeight: 500 }}>Cancel</button>
          <button onClick={onConfirm} style={{ flex: 1, padding: "10px", borderRadius: 9, background: "linear-gradient(135deg,#16c75a,#12a84c)", border: "none", color: "#021a0a", cursor: "pointer", fontFamily: C.font, fontSize: 13, fontWeight: 700, boxShadow: "0 4px 16px rgba(22,199,90,0.28)" }}>Confirm</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── Image carousel ── */
function ImageGallery({ images }) {
  const [current, setCurrent] = useState(0);
  if (!images?.length)
    return (
      <div style={{ height: 220, borderRadius: 12, background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: C.muted, fontSize: 13, fontFamily: C.font }}>No images</div>
    );
  return (
    <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", height: 240 }}>
      <AnimatePresence mode="wait">
        <motion.img
          key={current}
          src={localStorageServices.getApiHost() + images[current]}
          alt={`stadium-${current}`}
          initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      </AnimatePresence>
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top,rgba(7,10,15,0.7) 0%,transparent 50%)" }} />
      {images.length > 1 && (
        <>
          <button onClick={() => setCurrent(p => (p - 1 + images.length) % images.length)} style={navBtn("left")}><ChevronLeft size={16} /></button>
          <button onClick={() => setCurrent(p => (p + 1) % images.length)} style={navBtn("right")}><ChevronRight size={16} /></button>
          <div style={{ position: "absolute", bottom: 12, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 5 }}>
            {images.map((_, i) => (
              <button key={i} onClick={() => setCurrent(i)} style={{ width: i === current ? 18 : 6, height: 6, borderRadius: 3, background: i === current ? C.green : "rgba(255,255,255,0.3)", border: "none", cursor: "pointer", padding: 0, transition: "all 0.2s" }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const navBtn = (side) => ({
  position: "absolute", top: "50%", transform: "translateY(-50%)", [side]: 10,
  width: 32, height: 32, borderRadius: "50%", background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)",
  border: "1px solid rgba(255,255,255,0.12)", cursor: "pointer", color: "white",
  display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2,
});

/* ── KPI card ── */
function KpiCard({ icon: Icon, label, value, color = C.green, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.3 }}
      style={{ background: C.card2, borderRadius: 12, border: `1px solid ${C.border}`, padding: "14px 16px" }}>
      <div style={{ width: 32, height: 32, borderRadius: 8, marginBottom: 10, background: `${color}15`, border: `1px solid ${color}25`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon size={15} style={{ color }} />
      </div>
      <p style={{ margin: 0, fontSize: 11, color: C.muted, fontFamily: C.font, textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</p>
      <p style={{ margin: "4px 0 0", fontSize: 20, fontWeight: 700, color: C.text, fontFamily: C.font, letterSpacing: "-0.02em" }}>{value}</p>
    </motion.div>
  );
}

/* ── Action button ── */
function ActionBtn({ icon: Icon, label, onClick, variant = "default" }) {
  const variants = {
    default: { bg: "rgba(255,255,255,0.04)", border: C.border, color: C.muted, hover: { bg: "rgba(255,255,255,0.08)", color: C.text } },
    primary: { bg: "rgba(22,199,90,0.1)", border: "rgba(22,199,90,0.22)", color: C.green, hover: { bg: "rgba(22,199,90,0.18)", color: C.green } },
    danger:  { bg: "rgba(239,68,68,0.07)", border: "rgba(239,68,68,0.2)", color: "#5a3535", hover: { bg: "rgba(239,68,68,0.12)", color: "#ef4444" } },
    warning: { bg: "rgba(245,158,11,0.08)", border: "rgba(245,158,11,0.2)", color: "#6b5000", hover: { bg: "rgba(245,158,11,0.14)", color: "#f59e0b" } },
  };
  const v = variants[variant];
  return (
    <button onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 14px", borderRadius: 9, background: v.bg, border: `1px solid ${v.border}`, color: v.color, cursor: "pointer", fontFamily: C.font, fontSize: 12, fontWeight: 500, transition: "all 0.18s" }}
      onMouseEnter={e => { e.currentTarget.style.background = v.hover.bg; e.currentTarget.style.color = v.hover.color; }}
      onMouseLeave={e => { e.currentTarget.style.background = v.bg; e.currentTarget.style.color = v.color; }}
    >
      <Icon size={13} strokeWidth={2} />
      {label}
    </button>
  );
}

/* ── Section wrapper ── */
function Section({ title, icon: Icon, children, extra }) {
  return (
    <div style={{ background: C.card2, borderRadius: 12, border: `1px solid ${C.border}`, overflow: "hidden" }}>
      <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 8 }}>
        <Icon size={14} style={{ color: C.green }} />
        <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: C.text, fontFamily: C.font, flex: 1 }}>{title}</p>
        {extra}
      </div>
      <div style={{ padding: 16 }}>{children}</div>
    </div>
  );
}

/* ── DiscountCard ─────────────────────────────────────────────────────────── */
function DiscountCard({ discount, index, onDelete }) {
  const [hov, setHov] = useState(false);
  const pal = getPalette(index);
  const pct = discount.discountPercent ?? 0;
  const circumference = 2 * Math.PI * 22;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.3 }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? `${pal.dim}` : C.card2,
        border: `1px solid ${hov ? pal.bord : C.border}`,
        borderRadius: 14,
        overflow: "hidden",
        position: "relative",
        transition: "all .2s",
        transform: hov ? "translateY(-2px)" : "none",
        boxShadow: hov ? `0 8px 28px rgba(0,0,0,0.35)` : "none",
      }}
    >
      {/* top accent strip */}
      <div style={{ height: 3, background: `linear-gradient(90deg,transparent,${pal.accent},transparent)` }} />

      <div style={{ padding: "14px 16px" }}>
        {/* header row */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
          {/* donut ring */}
          <div style={{ flexShrink: 0, position: "relative", width: 56, height: 56 }}>
            <svg width="56" height="56" viewBox="0 0 56 56">
              <circle cx="28" cy="28" r="22" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
              <circle cx="28" cy="28" r="22" fill="none"
                stroke={pal.accent} strokeWidth="5"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                transform="rotate(-90 28 28)"
                style={{ transition: "stroke-dashoffset .5s ease" }}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 800, color: pal.accent, lineHeight: 1 }}>{pct}%</span>
            </div>
          </div>

          {/* name + meta */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{discount.name}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.muted, marginBottom: 3 }}>
              <CalendarDays size={11} style={{ color: pal.accent, flexShrink: 0 }} />
              {discount.dayOfWeek}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: pal.accent, fontWeight: 600 }}>
              <Clock size={11} style={{ flexShrink: 0 }} />
              {discount.startTime?.slice(0, 5)} – {discount.endTime?.slice(0, 5)}
            </div>
          </div>

          {/* active badge */}
          <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 4, background: discount.isActive ? "rgba(22,199,90,0.1)" : "rgba(239,68,68,0.08)", border: `1px solid ${discount.isActive ? "rgba(22,199,90,0.22)" : "rgba(239,68,68,0.2)"}`, borderRadius: 20, padding: "3px 9px" }}>
            <span style={{ width: 5, height: 5, borderRadius: "50%", background: discount.isActive ? C.green : "#ef4444", display: "inline-block", boxShadow: `0 0 6px ${discount.isActive ? "rgba(22,199,90,0.6)" : "rgba(239,68,68,0.5)"}` }} />
            <span style={{ fontSize: 10, fontWeight: 700, color: discount.isActive ? C.green : "#ef4444" }}>{discount.isActive ? "Active" : "Inactive"}</span>
          </div>
        </div>

        {/* stat pills row */}
        <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
          {[
            { icon: <Percent size={10} />, label: "Discount", value: `${pct}% off` },
            { icon: <CalendarDays size={10} />, label: "Day", value: discount.dayOfWeek?.slice(0, 3) },
            { icon: <Clock size={10} />, label: "Duration", value: (() => {
              const [sh, sm] = (discount.startTime || "0:0").split(":").map(Number);
              const [eh, em] = (discount.endTime   || "0:0").split(":").map(Number);
              const mins = (eh * 60 + em) - (sh * 60 + sm);
              return mins > 0 ? `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ""}` : "—";
            })() },
          ].map(p => (
            <div key={p.label} style={{ flex: 1, background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 8px", textAlign: "center" }}>
              <div style={{ color: pal.accent, display: "flex", justifyContent: "center", marginBottom: 3 }}>{p.icon}</div>
              <div style={{ fontSize: 11, fontWeight: 700, color: C.text }}>{p.value}</div>
              <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em", marginTop: 1 }}>{p.label}</div>
            </div>
          ))}
        </div>

        {/* footer action row */}
        <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 6, borderTop: `1px solid ${C.border}` }}>
          <button
            onClick={() => onDelete(discount.id)}
            style={{ display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 8, background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)", color: "#5a3535", cursor: "pointer", fontSize: 11, fontWeight: 600, fontFamily: C.font, transition: "all .15s" }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(239,68,68,0.12)"; e.currentTarget.style.color = "#ef4444"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(239,68,68,0.06)"; e.currentTarget.style.color = "#5a3535"; }}
          >
            <Trash2 size={11} strokeWidth={2} /> Delete
          </button>
        </div>
      </div>
    </motion.div>
  );
}

/* ── DiscountsSection ─────────────────────────────────────────────────────── */
function DiscountsSection({ discounts, onDelete, onAdd }) {
  const active   = discounts.filter(d => d.isActive).length;
  const inactive = discounts.length - active;

  return (
    <div style={{ background: C.card2, borderRadius: 14, border: `1px solid ${C.border}`, overflow: "hidden", marginTop: 20 }}>
      {/* header */}
      <div style={{ padding: "14px 18px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Tag size={13} style={{ color: "#f59e0b" }} />
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: C.text, fontFamily: C.font }}>Discounts</p>
          <p style={{ margin: "2px 0 0", fontSize: 11, color: C.muted, fontFamily: C.font }}>
            {discounts.length} total · <span style={{ color: C.green }}>{active} active</span>{inactive > 0 && <> · <span style={{ color: "#ef4444" }}>{inactive} inactive</span></>}
          </p>
        </div>
        <button
          onClick={onAdd}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 13px", borderRadius: 8, background: "rgba(22,199,90,0.1)", border: "1px solid rgba(22,199,90,0.22)", color: C.green, cursor: "pointer", fontFamily: C.font, fontSize: 12, fontWeight: 600, transition: "all .15s" }}
          onMouseEnter={e => e.currentTarget.style.background = "rgba(22,199,90,0.18)"}
          onMouseLeave={e => e.currentTarget.style.background = "rgba(22,199,90,0.10)"}
        >
          <Plus size={12} strokeWidth={2.5} /> Add Discount
        </button>
      </div>

      {/* summary bar */}
      {discounts.length > 0 && (
        <div style={{ padding: "10px 18px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 16 }}>
          {[
            { label: "Avg Discount", value: `${Math.round(discounts.reduce((s, d) => s + (d.discountPercent ?? 0), 0) / discounts.length)}%`, color: "#f59e0b" },
            { label: "Max Discount", value: `${Math.max(...discounts.map(d => d.discountPercent ?? 0))}%`,                                   color: C.green },
            { label: "Active",       value: `${active}/${discounts.length}`,                                                                  color: "#3b82f6" },
          ].map(s => (
            <div key={s.label} style={{ display: "flex", flexDirection: "column", gap: 1 }}>
              <span style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.08em", color: C.muted, fontFamily: C.font }}>{s.label}</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: s.color, fontFamily: C.font, letterSpacing: "-0.02em" }}>{s.value}</span>
            </div>
          ))}

          {/* stacked progress bar */}
          <div style={{ flex: 1, marginLeft: 8 }}>
            <div style={{ height: 5, background: "rgba(255,255,255,0.05)", borderRadius: 3, overflow: "hidden", display: "flex" }}>
              <div style={{ width: `${(active / discounts.length) * 100}%`, background: C.green, borderRadius: 3, transition: "width .5s" }} />
            </div>
            <div style={{ fontSize: 9, color: C.muted, marginTop: 3, fontFamily: C.font }}>{Math.round((active / discounts.length) * 100)}% active rate</div>
          </div>
        </div>
      )}

      {/* cards */}
      <div style={{ padding: 16 }}>
        {discounts.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "32px 20px", gap: 10 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Tag size={18} style={{ color: "#f59e0b" }} />
            </div>
            <p style={{ margin: 0, fontSize: 13, color: C.muted, fontFamily: C.font }}>No discounts yet</p>
            <button
              onClick={onAdd}
              style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 14px", borderRadius: 8, background: "rgba(22,199,90,0.08)", border: "1px solid rgba(22,199,90,0.2)", color: C.green, cursor: "pointer", fontFamily: C.font, fontSize: 12, fontWeight: 600 }}
            >
              <Plus size={12} /> Add your first discount
            </button>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 12 }}>
            {discounts.map((d, i) => (
              <DiscountCard key={d.id} discount={d} index={i} onDelete={onDelete} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════ MAIN ══════════════ */
function StadiumComponent() {
  const user = useSelector(getUserDetails);
  const location = useLocation();
  const adminId = location.state?.adminId;
  const adminid = adminId || user.userid;

  const { data, isLoading } = useGetAdminStadiumQuery(adminid);
  const [activeDeactiveStadium] = useActiveDeactiveStadiumMutation();
  const navigate = useNavigate();
  const toast = useToast();
  const [deleteDiscount] = useDeleteDiscountMutation();
  const [showEditor, setShowEditor] = useState(false);
  const [showFeatures, setShowFeatures] = useState(false);
  const [confirm, setConfirm] = useState(null);

  if (isLoading)
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, color: C.muted, fontFamily: C.font, gap: 10 }}>
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
          <TrendingUp size={18} style={{ color: C.green }} />
        </motion.div>
        Loading stadium…
      </div>
    );
  if (!data)
    return <div style={{ textAlign: "center", padding: 60, color: C.muted, fontFamily: C.font }}>No stadium found.</div>;

  const handleActiveDeactive = () => {
    setConfirm({
      message: `Are you sure you want to ${data.is_active ? "disable" : "enable"} this stadium?`,
      action: async () => {
        try {
          const res = await activeDeactiveStadium({ isActive: !data.is_active, stadiumId: data.id }).unwrap();
          toast.success(data.is_active ? "Stadium disabled" : "Stadium enabled", res.message);
        } catch (err) {
          toast.error("Action failed", err?.data?.message || "Something went wrong.");
        }
        setConfirm(null);
      },
    });
  };

  const handleDeleteDiscount = (discountId) => {
    setConfirm({
      message: "Delete this discount?",
      action: async () => {
        try {
          await deleteDiscount(discountId).unwrap();
          toast.success("Discount deleted");
        } catch (err) {
          toast.error("Error", err?.data?.message || "Failed to delete discount");
        }
        setConfirm(null);
      },
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}
      style={{ maxWidth: 760, fontFamily: C.font, color: C.text }}>

      {/* ── Page title ── */}
      <div style={{ marginBottom: 20, display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: "-0.03em", color: C.text }}>{data.name}</h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: C.muted, display: "flex", alignItems: "center", gap: 5 }}>
            <MapPin size={12} /> {data.location}
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 12px", borderRadius: 20, background: data.is_active ? "rgba(22,199,90,0.1)" : "rgba(239,68,68,0.08)", border: `1px solid ${data.is_active ? "rgba(22,199,90,0.25)" : "rgba(239,68,68,0.2)"}` }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: data.is_active ? C.green : "#ef4444", boxShadow: `0 0 8px ${data.is_active ? "rgba(22,199,90,0.7)" : "rgba(239,68,68,0.7)"}` }} />
          <span style={{ fontSize: 12, fontWeight: 600, color: data.is_active ? C.green : "#ef4444" }}>{data.is_active ? "Active" : "Disabled"}</span>
        </div>
      </div>

      {/* ── Action bar ── */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
        <ActionBtn icon={Edit2} label="Edit Stadium" onClick={() => navigate("/dashboard/stadium/editstadium", { state: { adminId: adminid } })} variant="primary" />
        <ActionBtn icon={ExternalLink} label="View on Maps" onClick={() => window.open(`https://www.google.com/maps?q=${data.latitude},${data.longitude}`, "_blank")} />
        <ActionBtn icon={Power} label={data.is_active ? "Disable" : "Enable"} onClick={handleActiveDeactive} variant={data.is_active ? "danger" : "primary"} />
        <ActionBtn icon={Trash2} label="Delete" onClick={() => toast.warning("Delete", "Delete function not yet implemented.")} variant="danger" />
      </div>

      {/* ── Image gallery ── */}
      <div style={{ marginBottom: 20 }}><ImageGallery images={data.images} /></div>

      {/* ── KPI grid ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 12, marginBottom: 20 }}>
        <KpiCard icon={DollarSign} label="Revenue"       value={`$${data.revenue}`}      delay={0}    />
        <KpiCard icon={CalendarDays} label="Today"       value={data.bookingstoday}       delay={0.05} color="#0ea5e9" />
        <KpiCard icon={TrendingUp} label="Total Bookings" value={data.totalbookings}      delay={0.1}  color="#a78bfa" />
        <KpiCard icon={Star} label="Rating"              value={`${data.rating} ★`}       delay={0.15} color="#f59e0b" />
      </div>

      {/* ── Info row ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 20 }}>
        {[
          { icon: DollarSign, color: C.green,   label: "Price / Hour", value: `$${data.price_per_hour}` },
          { icon: Users,      color: "#0ea5e9", label: "Capacity",     value: data.capacity ?? "—"       },
        ].map(r => (
          <div key={r.label} style={{ background: C.card2, borderRadius: 12, border: `1px solid ${C.border}`, padding: "14px 16px", display: "flex", alignItems: "center", gap: 10 }}>
            <r.icon size={14} style={{ color: r.color }} />
            <div>
              <p style={{ margin: 0, fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.07em" }}>{r.label}</p>
              <p style={{ margin: "3px 0 0", fontSize: 16, fontWeight: 700, color: C.text }}>{r.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Availability ── */}
      <Section title="Weekly Availability" icon={Clock} extra={<span style={{ fontSize: 11, color: C.muted }}>{data.availability?.length} day{data.availability?.length !== 1 ? "s" : ""} configured</span>}>
        {data.availability?.length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {data.availability.map((a, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 12px", borderRadius: 8, background: "rgba(22,199,90,0.04)", border: "1px solid rgba(22,199,90,0.1)" }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: C.text }}>{a.day}</span>
                <span style={{ fontSize: 12, color: C.green, fontWeight: 600 }}>{a.openTime?.slice(0, 5)} – {a.closeTime?.slice(0, 5)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ margin: 0, fontSize: 13, color: C.muted, fontStyle: "italic" }}>No availability set.</p>
        )}
      </Section>

      {/* ── Discounts — PREMIUM SECTION ── */}
      <DiscountsSection
        discounts={data.discounts ?? []}
        onDelete={handleDeleteDiscount}
        onAdd={() => navigate("/dashboard/stadium/addDiscount", { state: { stadiumId: data.id } })}
      />

      {/* ── Features ── */}
      <div style={{ marginTop: 20 }}>
        <Section title="Stadium Features" icon={Sparkles} extra={<span style={{ fontSize: 11, color: C.muted }}>{data.stadiumfeatures?.length} features</span>}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {data.stadiumfeatures?.map((f, i) => (
              <motion.div key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }}
                style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 12px", borderRadius: 20, background: "rgba(22,199,90,0.06)", border: "1px solid rgba(22,199,90,0.15)" }}>
                <span className="material-icons" style={{ fontSize: 14, color: C.green }}>{f.icon}</span>
                <span style={{ fontSize: 12, color: C.text, fontWeight: 500 }}>{f.name}</span>
              </motion.div>
            ))}
          </div>
        </Section>
      </div>

      {/* ── Quick actions ── */}
      <div style={{ display: "flex", gap: 10, marginTop: 20, flexWrap: "wrap" }}>
        <ActionBtn icon={Clock} label={showEditor ? "Hide Schedule Editor" : "Manage Slots"} onClick={() => setShowEditor(p => !p)} variant={showEditor ? "warning" : "default"} />
        <ActionBtn icon={Sparkles} label={showFeatures ? "Hide Features Editor" : "Edit Features"} onClick={() => setShowFeatures(p => !p)} variant={showFeatures ? "warning" : "default"} />
      </div>

      {/* ── Collapsible panels ── */}
      <AnimatePresence>
        {showEditor && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }} style={{ overflow: "hidden" }}>
            <StadiumAvailabilityEditor data={data} />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showFeatures && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }} style={{ overflow: "hidden" }}>
            <EditFeatures data={data} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Confirm dialog ── */}
      <AnimatePresence>
        {confirm && <ConfirmDialog message={confirm.message} onConfirm={confirm.action} onCancel={() => setConfirm(null)} />}
      </AnimatePresence>
    </motion.div>
  );
}

export default StadiumComponent;