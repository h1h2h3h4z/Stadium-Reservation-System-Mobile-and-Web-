import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
} from "@vis.gl/react-google-maps";
import { useGetAllUsersQuery } from "../auth/authApi";
import { useAddStadiumMutation } from "./stadiumApi";
import { useToast } from "@/Toast/ToastProvider";
import { useNavigate } from "react-router-dom";

// ─── tokens (matches AllStadiumsPage) ─────────────────────────────────────────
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
};

const MAP_ID = "4c71ad135038af8866806e9f";
const weekDays = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

// ─── shared field shell ───────────────────────────────────────────────────────
function Field({ label, required, error, children, hint }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 11, fontWeight: 700, color: C.textSec, textTransform: "uppercase", letterSpacing: "0.08em" }}>
        {label}{required && <span style={{ color: C.red, marginLeft: 2 }}>*</span>}
      </label>
      {children}
      {error ? (
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.red, fontWeight: 600 }}>
          <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>
      ) : hint ? (
        <div style={{ fontSize: 11, color: C.textTert }}>{hint}</div>
      ) : null}
    </div>
  );
}

const inputBase = (focus, hasError) => ({
  background: C.raised,
  border: `1px solid ${hasError ? C.red : focus ? C.blue : C.border}`,
  borderRadius: 8,
  padding: "9px 12px",
  fontSize: 13,
  color: C.text,
  outline: "none",
  transition: "border-color .15s, box-shadow .15s",
  width: "100%",
  boxSizing: "border-box",
  boxShadow: hasError ? `0 0 0 3px ${C.redDim}` : focus ? `0 0 0 3px ${C.blueDim}` : "none",
});

function Input({ label, required, error, hint, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <Field label={label} required={required} error={error} hint={hint}>
      <input
        {...props}
        onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
        style={{ ...inputBase(focus, !!error), ...(props.style || {}) }}
      />
    </Field>
  );
}

function Textarea({ label, required, error, hint, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <Field label={label} required={required} error={error} hint={hint}>
      <textarea
        {...props}
        onFocus={(e) => { setFocus(true); props.onFocus?.(e); }}
        onBlur={(e) => { setFocus(false); props.onBlur?.(e); }}
        style={{ ...inputBase(focus, !!error), resize: "vertical", minHeight: 90, fontFamily: "inherit", ...(props.style || {}) }}
      />
    </Field>
  );
}

// ─── searchable admin (player) select ─────────────────────────────────────────
function AdminSelect({ players, value, onChange, error, loading }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const selected = players?.find((p) => String(p.userid) === String(value));
  const filtered = useMemo(() => {
    if (!query.trim()) return players ?? [];
    const q = query.toLowerCase();
    return (players ?? []).filter((p) => p.name.toLowerCase().includes(q) || String(p.userid).includes(q));
  }, [players, query]);

  const initials = (name = "") =>
    name.split(" ").filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join("") || "?";

  return (
    <Field label="Assign Owner (Player)" required error={error} hint={!error && "Only players without an existing stadium are listed"}>
      <div ref={wrapRef} style={{ position: "relative" }}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          style={{
            ...inputBase(open, !!error),
            display: "flex", alignItems: "center", gap: 10, cursor: "pointer", textAlign: "left",
          }}
        >
          {selected ? (
            <>
              <div style={{ width: 22, height: 22, borderRadius: "50%", overflow: "hidden", flexShrink: 0, background: C.blueDim, border: `1px solid ${C.blueBord}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {selected.profile_image ? (
                  <img src={`http://localhost:3000/${selected.profile_image.replace(/^\//, "")}`} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <span style={{ fontSize: 9, fontWeight: 800, color: C.blue }}>{initials(selected.name)}</span>
                )}
              </div>
              <span style={{ flex: 1, color: C.text }}>{selected.name}</span>
              <span style={{ fontSize: 10, color: C.textTert, fontFamily: "monospace" }}>#{selected.userid}</span>
            </>
          ) : (
            <span style={{ flex: 1, color: C.textTert }}>{loading ? "Loading players…" : "Select a player to assign as owner"}</span>
          )}
          <svg width="12" height="12" fill="none" stroke={C.textSec} strokeWidth="2.2" viewBox="0 0 24 24" style={{ flexShrink: 0, transform: open ? "rotate(180deg)" : "none", transition: "transform .15s" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {open && (
          <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, background: C.surface, border: `1px solid ${C.bordHov}`, borderRadius: 10, boxShadow: "0 12px 32px rgba(0,0,0,0.5)", zIndex: 50, overflow: "hidden" }}>
            <div style={{ padding: 8, borderBottom: `1px solid ${C.border}` }}>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or ID…"
                style={{ ...inputBase(true, false), padding: "7px 10px", fontSize: 12 }}
              />
            </div>
            <div style={{ maxHeight: 220, overflowY: "auto" }}>
              {filtered.length === 0 ? (
                <div style={{ padding: "16px 12px", fontSize: 12, color: C.textTert, textAlign: "center" }}>No players found</div>
              ) : (
                filtered.map((p) => (
                  <button
                    key={p.userid}
                    type="button"
                    onClick={() => { onChange(p.userid); setOpen(false); setQuery(""); }}
                    style={{
                      width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 12px",
                      background: String(value) === String(p.userid) ? C.blueDim : "transparent",
                      border: "none", cursor: "pointer", textAlign: "left",
                    }}
                    onMouseEnter={(e) => { if (String(value) !== String(p.userid)) e.currentTarget.style.background = C.raised; }}
                    onMouseLeave={(e) => { if (String(value) !== String(p.userid)) e.currentTarget.style.background = "transparent"; }}
                  >
                    <div style={{ width: 24, height: 24, borderRadius: "50%", overflow: "hidden", flexShrink: 0, background: C.raised, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {p.profile_image ? (
                        <img src={`http://localhost:3000/${p.profile_image.replace(/^\//, "")}`} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        <span style={{ fontSize: 9, fontWeight: 800, color: C.textSec }}>{initials(p.name)}</span>
                      )}
                    </div>
                    <span style={{ flex: 1, fontSize: 13, color: C.text }}>{p.name}</span>
                    <span style={{ fontSize: 10, color: C.textTert, fontFamily: "monospace" }}>#{p.userid}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </Field>
  );
}

// ─── image dropzone ────────────────────────────────────────────────────────────
function ImageDropzone({ images, onAdd, onRemove, error }) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const addFiles = (fileList) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    const previews = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    onAdd(previews);
  };

  return (
    <Field label="Stadium Images" required error={error}>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `1.5px dashed ${error ? C.red : drag ? C.blue : C.border}`,
          borderRadius: 10, padding: "20px 14px", textAlign: "center", cursor: "pointer",
          background: drag ? C.blueDim : C.raised, transition: "all .15s",
        }}
      >
        <input ref={inputRef} type="file" multiple accept="image/*" onChange={(e) => addFiles(e.target.files)} style={{ display: "none" }} />
        <svg width="22" height="22" fill="none" stroke={drag ? C.blue : C.textSec} strokeWidth="1.6" viewBox="0 0 24 24" style={{ margin: "0 auto 6px" }}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M12 12v9m0-9l3 3m-3-3l-3 3" />
        </svg>
        <div style={{ fontSize: 12, fontWeight: 700, color: C.textSec }}>Drag images here, or click to browse</div>
        <div style={{ fontSize: 10, color: C.textTert, marginTop: 2 }}>PNG, JPG — multiple files supported</div>
      </div>

      {images.length > 0 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
          {images.map((img, i) => (
            <div key={i} style={{ position: "relative", width: 78, height: 78, borderRadius: 9, overflow: "hidden", border: `1px solid ${C.border}` }}>
              <img src={img.url} alt="preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onRemove(i); }}
                style={{ position: "absolute", top: 3, right: 3, width: 18, height: 18, borderRadius: "50%", background: "rgba(7,8,10,0.85)", border: `1px solid ${C.border}`, color: C.red, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
              >
                <svg width="9" height="9" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
              {i === 0 && (
                <span style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "rgba(7,8,10,0.85)", color: C.blue, fontSize: 8, fontWeight: 800, textAlign: "center", padding: "2px 0", letterSpacing: "0.06em" }}>COVER</span>
              )}
            </div>
          ))}
        </div>
      )}
    </Field>
  );
}

// ─── availability editor ──────────────────────────────────────────────────────
function AvailabilityEditor({ selectedDays, toggleDay, updateTime, error }) {
  return (
    <Field label="Working Days" required error={error} hint={!error && "Toggle the days this stadium is open and set hours"}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {weekDays.map((day) => {
          const selected = selectedDays.find((d) => d.day === day);
          return (
            <div
              key={day}
              style={{
                border: `1px solid ${selected ? C.blueBord : C.border}`,
                background: selected ? C.blueDim : C.raised,
                borderRadius: 9, padding: "9px 12px", transition: "all .15s",
              }}
            >
              <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
                <input type="checkbox" checked={!!selected} onChange={() => toggleDay(day)} style={{ accentColor: C.blue, width: 15, height: 15, cursor: "pointer" }} />
                <strong style={{ fontSize: 12.5, color: selected ? C.text : C.textSec, fontWeight: 700, flex: 1 }}>{day}</strong>
                {selected && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="time"
                      value={to24(selected.open)}
                      onChange={(e) => updateTime(day, "open", e.target.value)}
                      style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, padding: "5px 8px", fontSize: 12, color: C.text, outline: "none" }}
                    />
                    <span style={{ color: C.textTert, fontSize: 11 }}>–</span>
                    <input
                      type="time"
                      value={to24(selected.close)}
                      onChange={(e) => updateTime(day, "close", e.target.value)}
                      style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, padding: "5px 8px", fontSize: 12, color: C.text, outline: "none" }}
                    />
                  </div>
                )}
              </label>
            </div>
          );
        })}
      </div>
    </Field>
  );
}

// helpers to keep <input type="time"> happy while storing "10 AM"-style strings
function to24(label = "10:00 AM") {
  const m = label.match(/(\d{1,2}):?(\d{2})?\s*(AM|PM)?/i);
  if (!m) return "10:00";
  let h = parseInt(m[1], 10);
  const min = m[2] || "00";
  const mer = (m[3] || "").toUpperCase();
  if (mer === "PM" && h < 12) h += 12;
  if (mer === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${min}`;
}
function from24(value = "10:00") {
  const [hStr, min] = value.split(":");
  let h = parseInt(hStr, 10);
  const mer = h >= 12 ? "PM" : "AM";
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;
  return `${h12}:${min} ${mer}`;
}

// ─── map picker ────────────────────────────────────────────────────────────────
function MapPicker({ position, positionOfStadium, onPick, onClear, error }) {
  return (
    <Field label="Stadium Location" required error={error} hint={!error && "Click on the map to drop a pin at the stadium's exact location"}>
      <div style={{ borderRadius: 10, overflow: "hidden", border: `1px solid ${error ? C.red : C.border}` }}>
        {position ? (
          <div style={{ width: "100%", height: 280 }}>
            <Map
              defaultCenter={position}
              defaultZoom={13}
              mapId={MAP_ID}
              gestureHandling={"greedy"}
              disableDefaultUI={false}
              onClick={(e) => onPick(e.detail.latLng)}
              styles={[{ elementType: "geometry", stylers: [{ color: "#0d0e12" }] }]}
            >
              {positionOfStadium && (
                <AdvancedMarker position={positionOfStadium}>
                  <Pin background={C.blue} glyphColor={"#0d0e12"} borderColor={"#0d0e12"} />
                </AdvancedMarker>
              )}
            </Map>
          </div>
        ) : (
          <div style={{ height: 280, display: "flex", alignItems: "center", justifyContent: "center", background: C.raised, gap: 8, color: C.textSec, fontSize: 12 }}>
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Getting your location…
          </div>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
        {positionOfStadium ? (
          <span style={{ fontSize: 11, color: C.green, fontFamily: "monospace" }}>
            ✓ {positionOfStadium.lat.toFixed(5)}, {positionOfStadium.lng.toFixed(5)}
          </span>
        ) : (
          <span style={{ fontSize: 11, color: C.textTert }}>No pin placed yet</span>
        )}
        {positionOfStadium && (
          <button type="button" onClick={onClear} style={{ background: "none", border: "none", color: C.red, fontSize: 11, fontWeight: 700, cursor: "pointer", padding: 0 }}>
            Clear pin
          </button>
        )}
      </div>
    </Field>
  );
}

// ─── section header ────────────────────────────────────────────────────────────
function SectionHeader({ icon, title, n }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 2 }}>
      <div style={{ width: 22, height: 22, borderRadius: 6, background: C.blueDim, border: `1px solid ${C.blueBord}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 800, color: C.blue, flexShrink: 0 }}>
        {n}
      </div>
      <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", color: C.textSec }}>{title}</div>
      <div style={{ flex: 1, height: 1, background: C.border }} />
    </div>
  );
}

// ─── main component ────────────────────────────────────────────────────────────
function AddStadium() {
  const [position, setPosition] = useState(null);
  const [positionOfStadium, setPositionOfStadium] = useState(null);
  const [images, setImages] = useState([]);
  const [selectedDays, setSelectedDays] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
    const toast = useToast();
    const navigate = useNavigate();
  const { data: usersData, isLoading: usersLoading } = useGetAllUsersQuery();
  const [addStadium, { isLoading: saving }] = useAddStadiumMutation();

  const [data, setData] = useState({
    name: "",
    adminId: "",
    description: "",
    location: "",
    price_per_hour: "",
    rating: "",
    is_active: false,
    capacity: "",
  });

  const players = useMemo(() => {
    if (usersLoading) return [];
    return (usersData?.data ?? [])
      .filter((p) => p.role === "player")
      .map((p) => ({ userid: p.user_id, name: p.name, profile_image: p.profile_image }));
  }, [usersData, usersLoading]);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        console.error("Error getting location:", err);
        setPosition({ lat: 33.8938, lng: 35.5018 }); // Beirut fallback
      }
    );
  }, []);

  const set = (key, val) => {
    setData((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const toggleDay = (day) => {
    setSelectedDays((prev) => {
      const exists = prev.find((d) => d.day === day);
      if (exists) return prev.filter((d) => d.day !== day);
      return [...prev, { day, open: "10:00 AM", close: "10:00 PM" }];
    });
    if (errors.availability) setErrors((prev) => ({ ...prev, availability: undefined }));
  };

  const updateTime = (day, field, value24) => {
    setSelectedDays((prev) => prev.map((d) => (d.day === day ? { ...d, [field]: from24(value24) } : d)));
  };

  const handleImages = (previews) => {
    setImages((prev) => [...prev, ...previews]);
    if (errors.images) setErrors((prev) => ({ ...prev, images: undefined }));
  };
  const removeImage = (idx) => setImages((prev) => prev.filter((_, i) => i !== idx));

  const handlePick = (latLng) => {
    setPositionOfStadium(latLng);
    if (errors.position) setErrors((prev) => ({ ...prev, position: undefined }));
  };

  // ── validation ──
  const validate = () => {
    const e = {};
    if (!data.name.trim()) e.name = "Stadium name is required";
    if (!data.adminId) e.adminId = "Select a player to assign as owner";
    if (!data.description.trim()) e.description = "Add a short description";
    else if (data.description.trim().length < 10) e.description = "Description should be at least 10 characters";
    if (!data.location.trim()) e.location = "Location name is required";

    const price = parseFloat(data.price_per_hour);
    if (!data.price_per_hour) e.price_per_hour = "Price is required";
    else if (isNaN(price) || price <= 0) e.price_per_hour = "Enter a price greater than 0";

    const cap = parseInt(data.capacity, 10);
    if (!data.capacity) e.capacity = "Capacity is required";
    else if (isNaN(cap) || cap <= 0) e.capacity = "Enter a capacity greater than 0";
    else if (cap > 200) e.capacity = "That seems too high — check the number";

    const rating = parseFloat(data.rating);
    if (data.rating === "") e.rating = "Rating is required";
    else if (isNaN(rating) || rating < 0 || rating > 5) e.rating = "Rating must be between 0 and 5";

    if (images.length === 0) e.images = "Add at least one image";
    if (!positionOfStadium) e.position = "Click the map to set a location";
    if (selectedDays.length === 0) e.availability = "Select at least one working day";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSaveStadium = async () => {
    setSubmitAttempted(true);
    if (!validate()) {
      const first = document.querySelector("[data-field-error='true']");
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const formData = new FormData();
    formData.append("stadiumname", data.name);
    formData.append("description", data.description);
    formData.append("location", data.location);
    formData.append("priceperhour", data.price_per_hour);
    formData.append("rating", data.rating);
    formData.append("admin_id", data.adminId);
    formData.append("isactive", data.is_active);
    formData.append("capacity", data.capacity);
    formData.append("latitude", positionOfStadium.lat);
    formData.append("longitude", positionOfStadium.lng);
    formData.append("selecteddays", JSON.stringify(selectedDays));
    images.forEach((img) => formData.append("stadiumImages", img.file));

    try {
      await addStadium(formData).unwrap();
        toast.success("success","Stadium added successfully.",5000);
        navigate("/dashboard/superadminstadiums");
    } catch (err) {
        toast.error("error","Failed to add stadium.",5000);
    }
  };

  const fieldErr = (key) => (submitAttempted ? errors[key] : undefined);

  return (
    <div style={{ minHeight: "100vh", background: C.page, color: C.text, fontFamily: "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif" }}>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>

      {/* topbar */}
      <div style={{ background: C.surface, borderBottom: `1px solid ${C.border}`, padding: "13px 22px", display: "flex", alignItems: "center", gap: 12, position: "sticky", top: 0, zIndex: 20 }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: C.blueDim, border: `1px solid ${C.blueBord}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width="14" height="14" fill="none" stroke={C.blue} strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 800, color: C.text, lineHeight: 1.1 }}>Add New Stadium</div>
          <div style={{ fontSize: 10, color: C.textTert, marginTop: 1 }}>Fill in the details and assign an owner</div>
        </div>
      </div>

      <div style={{ maxWidth: 760, margin: "0 auto", padding: "22px 22px 60px" }}>
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 16, padding: 22, display: "flex", flexDirection: "column", gap: 18 }}>

          {/* 1. basic info */}
          <SectionHeader n={1} title="Basic Info" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }} data-field-error={!!fieldErr("name") || undefined}>
            <Input label="Stadium Name" required placeholder="e.g. City Arena" value={data.name}
              onChange={(e) => set("name", e.target.value)} error={fieldErr("name")} />
            <Input label="Location" required placeholder="e.g. Beirut, Lebanon" value={data.location}
              onChange={(e) => set("location", e.target.value)} error={fieldErr("location")} />
          </div>
          <Textarea label="Description" required placeholder="Describe the stadium's facilities, surface type, and amenities…"
            value={data.description} onChange={(e) => set("description", e.target.value)} error={fieldErr("description")} />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
            <Input label="Price / Hour ($)" required type="number" min="0" step="0.01" placeholder="10.00"
              value={data.price_per_hour} onChange={(e) => set("price_per_hour", e.target.value)} error={fieldErr("price_per_hour")} />
            <Input label="Capacity" required type="number" min="1" placeholder="12"
              value={data.capacity} onChange={(e) => set("capacity", e.target.value)} error={fieldErr("capacity")} />
            <Input label="Rating" required type="number" min="0" max="5" step="0.1" placeholder="0–5"
              value={data.rating} onChange={(e) => set("rating", e.target.value)} error={fieldErr("rating")} />
          </div>

          {/* status toggle */}
          <Field label="Status">
            <button type="button" onClick={() => set("is_active", !data.is_active)}
              style={{ display: "flex", alignItems: "center", gap: 8, background: data.is_active ? C.greenDim : C.raised, border: `1px solid ${data.is_active ? C.greenBord : C.border}`, borderRadius: 8, padding: "9px 14px", cursor: "pointer", color: data.is_active ? C.green : C.textSec, fontSize: 12.5, fontWeight: 700, width: "fit-content" }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: data.is_active ? C.green : C.textTert }} />
              {data.is_active ? "Active — bookable immediately" : "Inactive — hidden from players"}
            </button>
          </Field>

          {/* 2. owner */}
          <SectionHeader n={2} title="Owner" />
          <AdminSelect players={players} value={data.adminId} onChange={(v) => set("adminId", v)} error={fieldErr("adminId")} loading={usersLoading} />

          {/* 3. images */}
          <SectionHeader n={3} title="Media" />
          <ImageDropzone images={images} onAdd={handleImages} onRemove={removeImage} error={fieldErr("images")} />

          {/* 4. location */}
          <SectionHeader n={4} title="Map Location" />
          <MapPicker position={position} positionOfStadium={positionOfStadium} onPick={handlePick} onClear={() => setPositionOfStadium(null)} error={fieldErr("position")} />

          {/* 5. availability */}
          <SectionHeader n={5} title="Availability" />
          <AvailabilityEditor selectedDays={selectedDays} toggleDay={toggleDay} updateTime={updateTime} error={fieldErr("availability")} />

          {/* submit */}
          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            <button
              onClick={handleSaveStadium}
              disabled={saving}
              style={{ flex: 1, padding: "12px", borderRadius: 10, background: C.blueDim, border: `1px solid ${C.blueBord}`, color: C.blue, fontSize: 13.5, fontWeight: 800, cursor: saving ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, opacity: saving ? 0.7 : 1, transition: "all .15s" }}
            >
              {saving ? (
                <>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" style={{ animation: "spin 1s linear infinite" }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Creating stadium…
                </>
              ) : (
                <>
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Create Stadium
                </>
              )}
            </button>
          </div>

          {submitAttempted && Object.keys(errors).length > 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.redDim, border: `1px solid ${C.redBord}`, borderRadius: 9, padding: "10px 13px", fontSize: 12, color: C.red, fontWeight: 600 }}>
              <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Fix the {Object.keys(errors).length} highlighted field{Object.keys(errors).length > 1 ? "s" : ""} above before submitting.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AddStadium;