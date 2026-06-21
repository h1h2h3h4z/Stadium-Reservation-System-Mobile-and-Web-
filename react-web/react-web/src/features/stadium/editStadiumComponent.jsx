import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSelector } from "react-redux";
import {
  Map, AdvancedMarker, Pin,
} from "@vis.gl/react-google-maps";
import {
  Building2, MapPin, FileText, Users, DollarSign, Star,
  ToggleLeft, ToggleRight, ImagePlus, Trash2, Save,
  Loader2, CalendarDays, Navigation, XCircle,
  ChevronDown, ChevronUp, AlertTriangle, Eye,
} from "lucide-react";
import { useEditStadiumMutation, useGetAdminStadiumQuery } from "./stadiumApi";
import { getUserDetails } from "../auth/authSelectors";
import localStorageServices from "@/services/localStorageServices";
import StadiumAvailabilityEditor from "./StadiumAvailabilityEditor";
import ErrorPanel from "./ErrorPanel";
import { useToast } from "@/Toast/ToastProvider";
import { useLocation } from "react-router-dom";
/* ── Design tokens (same system as dashboard & stadium panel) ── */
const C = {
  bg:      "#070a0f",
  card:    "#0b0f18",
  card2:   "#0f1520",
  border:  "rgba(255,255,255,0.07)",
  green:   "#16c75a",
  blue:    "#0ea5e9",
  red:     "#ef4444",
  amber:   "#f59e0b",
  muted:   "#3d5166",
  text:    "#dde8f5",
  font:    "'Geist Variable', sans-serif",
};

/* ──────────────── Reusable sub-components ──────────────── */

/** Animated form field */
function Field({ label, icon: Icon, children, required }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label style={{
        display: "flex", alignItems: "center", gap: 6,
        fontSize: 11, fontWeight: 600, letterSpacing: "0.09em",
        textTransform: "uppercase", color: C.muted, fontFamily: C.font,
      }}>
        {Icon && <Icon size={11} style={{ color: C.muted }} />}
        {label}
        {required && <span style={{ color: C.red, marginLeft: 1 }}>*</span>}
      </label>
      {children}
    </div>
  );
}

/** Styled text input */
function StyledInput({ value, onChange, placeholder, type = "text", min, max, rows, multiline }) {
  const [focused, setFocused] = useState(false);
  const base = {
    width: "100%", padding: "11px 14px",
    borderRadius: 9,
    border: `1px solid ${focused ? C.green : C.border}`,
    background: focused ? "rgba(22,199,90,0.03)" : "rgba(255,255,255,0.02)",
    color: C.text, fontFamily: C.font, fontSize: 13,
    outline: "none", resize: multiline ? "vertical" : "none",
    boxShadow: focused ? "0 0 0 3px rgba(22,199,90,0.08)" : "none",
    transition: "all 0.18s ease",
    boxSizing: "border-box",
  };
  return multiline
    ? <textarea rows={rows || 3} value={value} onChange={onChange} placeholder={placeholder}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ ...base }} />
    : <input type={type} min={min} max={max} value={value} onChange={onChange}
        placeholder={placeholder}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ ...base }} />;
}

/** Section card with header */
function SectionCard({ title, icon: Icon, children, badge, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      style={{
        background: C.card2, borderRadius: 14,
        border: `1px solid ${C.border}`, overflow: "hidden",
      }}
    >
      <button
        onClick={() => setOpen(p => !p)}
        style={{
          width: "100%", display: "flex", alignItems: "center", gap: 10,
          padding: "14px 18px", background: "none", border: "none",
          borderBottom: open ? `1px solid ${C.border}` : "none",
          cursor: "pointer", textAlign: "left",
        }}
      >
        <div style={{
          width: 30, height: 30, borderRadius: 8, flexShrink: 0,
          background: "rgba(22,199,90,0.1)", border: "1px solid rgba(22,199,90,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Icon size={14} style={{ color: C.green }} />
        </div>
        <span style={{ flex: 1, fontSize: 14, fontWeight: 700, color: C.text, fontFamily: C.font }}>
          {title}
        </span>
        {badge && (
          <span style={{
            fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 20,
            background: "rgba(22,199,90,0.1)", border: "1px solid rgba(22,199,90,0.2)",
            color: C.green, letterSpacing: "0.06em",
          }}>{badge}</span>
        )}
        {open ? <ChevronUp size={14} style={{ color: C.muted }} /> : <ChevronDown size={14} style={{ color: C.muted }} />}
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ padding: "18px 18px" }}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** Toggle switch */
function Toggle({ checked, onChange, label }) {
  return (
    <div
      style={{
        display: "flex", alignItems: "center", gap: 12, cursor: "pointer",
        padding: "12px 14px", borderRadius: 9,
        background: checked ? "rgba(22,199,90,0.06)" : "rgba(255,255,255,0.02)",
        border: `1px solid ${checked ? "rgba(22,199,90,0.2)" : C.border}`,
        transition: "all 0.2s",
      }}
      onClick={onChange}
    >
      <div style={{
        width: 40, height: 22, borderRadius: 11, position: "relative",
        background: checked ? C.green : "rgba(255,255,255,0.08)",
        border: `1px solid ${checked ? C.green : "rgba(255,255,255,0.12)"}`,
        transition: "all 0.22s ease",
        boxShadow: checked ? "0 0 12px rgba(22,199,90,0.35)" : "none",
        flexShrink: 0,
      }}>
        <motion.div
          animate={{ x: checked ? 20 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
          style={{
            position: "absolute", top: 2.5, width: 15, height: 15,
            borderRadius: "50%", background: "white",
            boxShadow: "0 1px 4px rgba(0,0,0,0.4)",
          }}
        />
      </div>
      <div>
        <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: C.text, fontFamily: C.font }}>{label}</p>
        <p style={{ margin: 0, fontSize: 11, color: C.muted, fontFamily: C.font }}>
          {checked ? "Stadium is publicly visible" : "Stadium is hidden from users"}
        </p>
      </div>
      {checked
        ? <ToggleRight size={16} style={{ color: C.green, marginLeft: "auto" }} />
        : <ToggleLeft  size={16} style={{ color: C.muted, marginLeft: "auto" }} />}
    </div>
  );
}

/** Confirm dialog */
function ConfirmDialog({ message, onConfirm, onCancel, variant = "primary" }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: "fixed", inset: 0, zIndex: 300,
        background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)",
        display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
      }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 30 }}
        onClick={e => e.stopPropagation()}
        style={{
          background: "#0b0f18", borderRadius: 16,
          border: `1px solid ${C.border}`, padding: "28px",
          maxWidth: 380, width: "100%",
          boxShadow: "0 32px 80px rgba(0,0,0,0.7)",
          fontFamily: C.font,
        }}
      >
        <div style={{
          width: 44, height: 44, borderRadius: 12, marginBottom: 16,
          background: "rgba(22,199,90,0.1)", border: "1px solid rgba(22,199,90,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Save size={20} style={{ color: C.green }} />
        </div>
        <h3 style={{ margin: "0 0 8px", fontSize: 17, fontWeight: 700, color: C.text, letterSpacing: "-0.02em" }}>
          Save changes?
        </h3>
        <p style={{ margin: "0 0 24px", fontSize: 13, color: C.muted, lineHeight: 1.6 }}>{message}</p>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={onCancel} style={{
            flex: 1, padding: "11px", borderRadius: 9, cursor: "pointer",
            background: "rgba(255,255,255,0.04)", border: `1px solid ${C.border}`,
            color: C.muted, fontFamily: C.font, fontSize: 13, fontWeight: 500,
            transition: "all 0.15s",
          }}
            onMouseEnter={e => e.currentTarget.style.color = C.text}
            onMouseLeave={e => e.currentTarget.style.color = C.muted}
          >
            Cancel
          </button>
          <button onClick={onConfirm} style={{
            flex: 1, padding: "11px", borderRadius: 9, cursor: "pointer",
            background: "linear-gradient(135deg, #16c75a, #12a84c)", border: "none",
            color: "#021a0a", fontFamily: C.font, fontSize: 13, fontWeight: 700,
            boxShadow: "0 4px 18px rgba(22,199,90,0.3)",
          }}>
            Save changes
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** Image thumbnail card */
function ImageCard({ src, onDelete, isNew }) {
  const [hovered, setHovered] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.2 }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative", borderRadius: 10, overflow: "hidden",
        width: 100, height: 80, flexShrink: 0,
        border: `1px solid ${isNew ? "rgba(22,199,90,0.3)" : C.border}`,
        boxShadow: isNew ? "0 0 12px rgba(22,199,90,0.12)" : "none",
      }}
    >
      <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />

      {/* New badge */}
      {isNew && (
        <div style={{
          position: "absolute", top: 4, left: 4,
          background: C.green, color: "#021a0a",
          fontSize: 8, fontWeight: 700, fontFamily: C.font,
          padding: "2px 5px", borderRadius: 4, letterSpacing: "0.06em",
          textTransform: "uppercase",
        }}>NEW</div>
      )}

      {/* Delete overlay */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            style={{
              position: "absolute", inset: 0,
              background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <button onClick={onDelete} style={{
              width: 32, height: 32, borderRadius: "50%",
              background: "rgba(239,68,68,0.9)", border: "none",
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              color: "white",
            }}>
              <Trash2 size={13} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ══════════════════════ MAIN COMPONENT ══════════════════════ */
function EditStadiumComponent() {
  const [showSchedule,       setShowSchedule]       = useState(false);
  const [isReplacingLocation,setIsReplacingLocation] = useState(false);
  const [error,              setError]               = useState("");
  const [markerPosition,     setMarkerPosition]      = useState(null);
  const [stadiumImages,      setStadiumImages]       = useState([]); // new File[]
  const [confirm,            setConfirm]             = useState(false);

  const [formData, setFormData] = useState({
    name: "", location: "", description: "",
    capacity: "", price_per_hour: "", rating: "",
    is_active: false, images: [],
  });

  const fileRef        = useRef();
  const user           = useSelector(getUserDetails);
  const toast          = useToast();
  const IMG_HOST       = localStorageServices.getApiHost();
const location = useLocation()
    const adminId = location.state?.adminId;

  const { data, isLoading } = useGetAdminStadiumQuery(adminId);
  const [editStadium, { isLoading: isSaving }]      = useEditStadiumMutation();

  useEffect(() => {
    if (!data) return;
    setMarkerPosition({ lat: parseFloat(data.latitude), lng: parseFloat(data.longitude) });
    setFormData({
      name: data.name || "", location: data.location || "",
      description: data.description || "", capacity: data.capacity || "",
      price_per_hour: data.price_per_hour || "", rating: data.rating || "",
      is_active: data.is_active || false, images: data.images || [],
    });
  }, [data]);

  const change = (field, val) => setFormData(p => ({ ...p, [field]: val }));

  const handleMapClick = (e) => {
    if (!isReplacingLocation) return;
    setMarkerPosition({ lat: e.detail.latLng.lat, lng: e.detail.latLng.lng });
    setIsReplacingLocation(false);
    toast.success("Location updated", "Marker repositioned on the map.");
  };

  const handleDeleteExisting = (index) => {
    setFormData(p => ({ ...p, images: p.images.filter((_, i) => i !== index) }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setStadiumImages(prev => {
      const keys = new Set(prev.map(f => `${f.name}-${f.size}-${f.lastModified}`));
      return [...prev, ...files.filter(f => !keys.has(`${f.name}-${f.size}-${f.lastModified}`))];
    });
    e.target.value = "";
  };

  const validate = () => {
    const { name, location, description, capacity, price_per_hour, rating } = formData;
    if (!name || !location || !description || !capacity || !price_per_hour || !rating)
      return "Please fill all required fields before saving.";
    if (!markerPosition)
      return "Please set the stadium location on the map.";
    return null;
  };

  const handleSaveChanges = async () => {
    setError("");
    const validErr = validate();
    if (validErr) { setError(validErr); return; }
    setConfirm(true);
  };

  const doSave = async () => {
    setConfirm(false);
    try {
      const fd = new FormData();
      fd.append("name",           formData.name);
      fd.append("location",       formData.location);
      fd.append("description",    formData.description);
      fd.append("capacity",       Number(formData.capacity));
      fd.append("price_per_hour", Number(formData.price_per_hour));
      fd.append("rating",         Number(formData.rating));
      fd.append("is_active",      formData.is_active);
      fd.append("place",          JSON.stringify(markerPosition));
      fd.append("existingImages", JSON.stringify(formData.images));
      stadiumImages.forEach(f => fd.append("stadiumImages", f));

      const res = await editStadium({ stadiumData: fd, stadiumId: data.id }).unwrap();
      toast.success("Stadium updated", res.message || "All changes have been saved.");
      setStadiumImages([]);
    } catch (err) {
      const msg = err?.data?.message || "Failed to update stadium.";
      setError(msg);
      toast.error("Save failed", msg);
    }
  };

  /* ── loading states ── */
  if (isLoading) return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 40, color: C.muted, fontFamily: C.font }}>
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
        <Loader2 size={18} style={{ color: C.green }} />
      </motion.div>
      Loading stadium data…
    </div>
  );
  if (!data || !markerPosition) return (
    <div style={{ padding: 40, color: C.muted, fontFamily: C.font }}>Stadium not found.</div>
  );

  const totalImages = formData.images.length + stadiumImages.length;

  return (
    <>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        input[type="time"]::-webkit-calendar-picker-indicator { filter: invert(0.5); }
        input[type="number"]::-webkit-inner-spin-button { opacity: 0.4; }
        ::placeholder { color: #3d5166; }
        textarea { font-family: 'Geist Variable', sans-serif; }
      `}</style>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        style={{ maxWidth: 720, fontFamily: C.font, color: C.text }}
      >
        {/* ── Page header ── */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: "rgba(22,199,90,0.1)", border: "1px solid rgba(22,199,90,0.2)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Building2 size={17} style={{ color: C.green }} />
            </div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: "-0.03em", color: C.text }}>
              Edit Stadium
            </h1>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: C.muted, paddingLeft: 46 }}>
            {data.name} · Changes are saved to the live listing
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

          {/* ══ 1. MAP ══ */}
          <SectionCard title="Stadium Location" icon={MapPin} badge={isReplacingLocation ? "Selecting…" : undefined}>
            <div style={{ display: "flex", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
              <button
                onClick={() => setIsReplacingLocation(p => !p)}
                style={{
                  display: "flex", alignItems: "center", gap: 7,
                  padding: "9px 16px", borderRadius: 9, border: "none",
                  background: isReplacingLocation
                    ? "rgba(239,68,68,0.1)" : "rgba(14,165,233,0.1)",
                  border: `1px solid ${isReplacingLocation ? "rgba(239,68,68,0.25)" : "rgba(14,165,233,0.25)"}`,
                  color: isReplacingLocation ? C.red : C.blue,
                  cursor: "pointer", fontFamily: C.font, fontSize: 12, fontWeight: 600,
                  transition: "all 0.18s",
                }}
              >
                {isReplacingLocation
                  ? <><XCircle size={13} /> Cancel – click map to place</>
                  : <><Navigation size={13} /> Replace Location</>}
              </button>

              <button
                onClick={() => window.open(`https://www.google.com/maps?q=${markerPosition.lat},${markerPosition.lng}`, "_blank")}
                style={{
                  display: "flex", alignItems: "center", gap: 7,
                  padding: "9px 14px", borderRadius: 9,
                  background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`,
                  color: C.muted, cursor: "pointer", fontFamily: C.font, fontSize: 12, fontWeight: 500,
                  transition: "all 0.18s",
                }}
                onMouseEnter={e => e.currentTarget.style.color = C.text}
                onMouseLeave={e => e.currentTarget.style.color = C.muted}
              >
                <Eye size={13} /> Preview on Google Maps
              </button>
            </div>

            {isReplacingLocation && (
              <motion.div
                initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
                style={{
                  marginBottom: 10, padding: "10px 14px", borderRadius: 9,
                  background: "rgba(14,165,233,0.07)", border: "1px solid rgba(14,165,233,0.2)",
                  display: "flex", alignItems: "center", gap: 8,
                  fontSize: 12, color: C.blue, fontFamily: C.font,
                }}
              >
                <Navigation size={13} />
                Click anywhere on the map to move the stadium pin.
              </motion.div>
            )}

            <div style={{
              borderRadius: 10, overflow: "hidden",
              border: `1px solid ${isReplacingLocation ? "rgba(14,165,233,0.3)" : C.border}`,
              boxShadow: isReplacingLocation ? "0 0 0 3px rgba(14,165,233,0.08)" : "none",
              transition: "all 0.25s",
              cursor: isReplacingLocation ? "crosshair" : "default",
            }}>
              <Map
                defaultCenter={markerPosition}
                defaultZoom={16}
                mapId="4c71ad135038af8866806e9f"
                style={{ width: "100%", height: 280 }}
                onClick={handleMapClick}
              >
                <AdvancedMarker position={markerPosition}>
                  <Pin
                    background={isReplacingLocation ? C.red : "#FBBC04"}
                    borderColor="#000"
                    glyphColor="#000"
                  />
                </AdvancedMarker>
              </Map>
            </div>

            {/* Coordinates */}
            <div style={{
              marginTop: 10, display: "flex", gap: 10,
            }}>
              {[
                { label: "Latitude",  value: markerPosition.lat.toFixed(6) },
                { label: "Longitude", value: markerPosition.lng.toFixed(6) },
              ].map(c => (
                <div key={c.label} style={{
                  flex: 1, padding: "8px 12px", borderRadius: 8,
                  background: "rgba(255,255,255,0.02)", border: `1px solid ${C.border}`,
                }}>
                  <p style={{ margin: 0, fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>{c.label}</p>
                  <p style={{ margin: "3px 0 0", fontSize: 13, color: C.text, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{c.value}</p>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* ══ 2. BASIC INFO ══ */}
          <SectionCard title="Basic Information" icon={Building2}>
            <div style={{ display: "grid", gap: 14 }}>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <Field label="Stadium Name" icon={Building2} required>
                  <StyledInput value={formData.name} placeholder="e.g. Al Nour Stadium"
                    onChange={e => change("name", e.target.value)} />
                </Field>
                <Field label="Location" icon={MapPin} required>
                  <StyledInput value={formData.location} placeholder="e.g. Beirut, Lebanon"
                    onChange={e => change("location", e.target.value)} />
                </Field>
              </div>

              <Field label="Description" icon={FileText} required>
                <StyledInput multiline rows={3} value={formData.description}
                  placeholder="Describe the stadium, facilities, surface type…"
                  onChange={e => change("description", e.target.value)} />
              </Field>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                <Field label="Capacity" icon={Users} required>
                  <StyledInput type="number" min={1} value={formData.capacity}
                    placeholder="e.g. 20" onChange={e => change("capacity", e.target.value)} />
                </Field>
                <Field label="Price / Hour ($)" icon={DollarSign} required>
                  <StyledInput type="number" min={1} value={formData.price_per_hour}
                    placeholder="e.g. 15" onChange={e => change("price_per_hour", e.target.value)} />
                </Field>
                <Field label="Rating (1–5)" icon={Star} required>
                  <StyledInput type="number" min={1} max={5} value={formData.rating}
                    placeholder="e.g. 4" onChange={e => change("rating", e.target.value)} />
                </Field>
              </div>

              <Field label="Visibility">
                <Toggle
                  checked={formData.is_active}
                  onChange={() => change("is_active", !formData.is_active)}
                  label="Active Stadium"
                />
              </Field>
            </div>
          </SectionCard>

          {/* ══ 3. IMAGES ══ */}
          <SectionCard title="Stadium Images" icon={ImagePlus} badge={`${totalImages} image${totalImages !== 1 ? "s" : ""}`}>

            {/* Existing images */}
            {formData.images.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ margin: "0 0 8px", fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  Saved images
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <AnimatePresence>
                    {formData.images.map((img, i) => (
                      <ImageCard key={img} src={IMG_HOST + img}
                        onDelete={() => handleDeleteExisting(i)} />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {/* New images */}
            {stadiumImages.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <p style={{ margin: "0 0 8px", fontSize: 11, color: C.green, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  New uploads ({stadiumImages.length})
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <AnimatePresence>
                    {stadiumImages.map((file, i) => (
                      <ImageCard key={i} src={URL.createObjectURL(file)} isNew
                        onDelete={() => setStadiumImages(p => p.filter((_, j) => j !== i))} />
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            )}

            {/* Upload drop zone */}
            <input ref={fileRef} type="file" multiple accept="image/*"
              onChange={handleFileChange} style={{ display: "none" }} />

            <button
              onClick={() => fileRef.current?.click()}
              style={{
                width: "100%", padding: "20px", borderRadius: 10,
                border: `2px dashed ${C.border}`,
                background: "rgba(255,255,255,0.01)",
                color: C.muted, cursor: "pointer", fontFamily: C.font,
                display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                transition: "all 0.18s",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = "rgba(22,199,90,0.35)";
                e.currentTarget.style.background  = "rgba(22,199,90,0.03)";
                e.currentTarget.style.color = C.green;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = C.border;
                e.currentTarget.style.background  = "rgba(255,255,255,0.01)";
                e.currentTarget.style.color = C.muted;
              }}
            >
              <ImagePlus size={22} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>Click to add images</span>
              <span style={{ fontSize: 11 }}>JPG, PNG, WEBP accepted</span>
            </button>
          </SectionCard>

          {/* ══ 4. AVAILABILITY (read-only preview) ══ */}
          <SectionCard title="Current Availability" icon={CalendarDays}
            badge={`${data.availability?.length ?? 0} days`}
            defaultOpen={false}
          >
            {data.availability?.length ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {data.availability.map((slot, i) => (
                  <div key={i} style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    padding: "9px 14px", borderRadius: 9,
                    background: "rgba(22,199,90,0.04)", border: "1px solid rgba(22,199,90,0.1)",
                  }}>
                    <span style={{ fontSize: 13, fontWeight: 500, color: C.text }}>{slot.day}</span>
                    <span style={{ fontSize: 12, color: C.green, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                      {slot.openTime?.slice(0,5)} → {slot.closeTime?.slice(0,5)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, fontSize: 13, color: C.muted, fontStyle: "italic" }}>No availability configured.</p>
            )}

            {/* Edit schedule toggle */}
            <div style={{ marginTop: 14 }}>
              {showSchedule ? (
                <>
                  <div style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "10px 14px", borderRadius: 9, marginBottom: 12,
                    background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.2)",
                  }}>
                    <AlertTriangle size={13} style={{ color: C.amber, flexShrink: 0 }} />
                    <p style={{ margin: 0, fontSize: 12, color: C.amber, fontFamily: C.font }}>
                      Changing the schedule may affect existing bookings.
                    </p>
                  </div>
                  <StadiumAvailabilityEditor data={data} />
                  <button
                    onClick={() => setShowSchedule(false)}
                    style={{
                      marginTop: 10, display: "flex", alignItems: "center", gap: 6,
                      padding: "8px 14px", borderRadius: 8,
                      background: "rgba(255,255,255,0.03)", border: `1px solid ${C.border}`,
                      color: C.muted, cursor: "pointer", fontFamily: C.font, fontSize: 12,
                      transition: "all 0.15s",
                    }}
                    onMouseEnter={e => e.currentTarget.style.color = C.text}
                    onMouseLeave={e => e.currentTarget.style.color = C.muted}
                  >
                    <ChevronUp size={12} /> Hide schedule editor
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setShowSchedule(true)}
                  style={{
                    display: "flex", alignItems: "center", gap: 7,
                    padding: "9px 16px", borderRadius: 9,
                    background: "rgba(22,199,90,0.07)", border: "1px solid rgba(22,199,90,0.18)",
                    color: C.green, cursor: "pointer", fontFamily: C.font,
                    fontSize: 12, fontWeight: 600, transition: "all 0.18s",
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(22,199,90,0.12)"}
                  onMouseLeave={e => e.currentTarget.style.background = "rgba(22,199,90,0.07)"}
                >
                  <CalendarDays size={13} /> Edit Schedule
                </button>
              )}
            </div>
          </SectionCard>

          {/* ══ ERROR PANEL ══ */}
          <ErrorPanel error={error} onClose={() => setError("")} />

          {/* ══ SAVE BUTTON ══ */}
          <motion.div
            style={{
              position: "sticky", bottom: 16, zIndex: 10,
              background: "rgba(7,10,15,0.85)", backdropFilter: "blur(12px)",
              border: `1px solid ${C.border}`, borderRadius: 12,
              padding: "14px 18px",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              gap: 12, flexWrap: "wrap",
            }}
          >
            <div>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: C.text }}>Ready to save?</p>
              <p style={{ margin: 0, fontSize: 11, color: C.muted }}>
                {stadiumImages.length > 0 && `${stadiumImages.length} new image${stadiumImages.length > 1 ? "s" : ""} queued · `}
                Changes will update the live listing immediately.
              </p>
            </div>

            <button
              onClick={handleSaveChanges}
              disabled={isSaving}
              style={{
                display: "flex", alignItems: "center", gap: 8,
                padding: "12px 24px", borderRadius: 10, border: "none",
                background: isSaving
                  ? "rgba(22,199,90,0.4)"
                  : "linear-gradient(135deg, #16c75a, #12a84c)",
                color: "#021a0a", cursor: isSaving ? "not-allowed" : "pointer",
                fontFamily: C.font, fontWeight: 700, fontSize: 14,
                boxShadow: isSaving ? "none" : "0 6px 24px rgba(22,199,90,0.32)",
                transition: "all 0.18s", letterSpacing: "0.01em",
                flexShrink: 0,
              }}
            >
              {isSaving
                ? <><Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> Saving…</>
                : <><Save size={15} /> Save Changes</>}
            </button>
          </motion.div>

        </div>
      </motion.div>

      {/* ══ Confirm dialog ══ */}
      <AnimatePresence>
        {confirm && (
          <ConfirmDialog
            message="This will update your stadium listing immediately and is visible to all users."
            onConfirm={doSave}
            onCancel={() => setConfirm(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

export default EditStadiumComponent;