import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Save, Check, Loader2 } from "lucide-react";
import { useEditFeaturesMutation, useGetFeatursQuery } from "./stadiumApi";
import { useToast } from "@/Toast/ToastProvider";
const C = {
  card:   "#0f1520",
  border: "rgba(255,255,255,0.07)",
  green:  "#16c75a",
  muted:  "#3d5166",
  text:   "#dde8f5",
  font:   "'Geist Variable', sans-serif",
};

/* Map icon name → emoji fallback if Material Icons not loaded */
const ICON_EMOJI = {
  grass:         "🌿",
  room:          "🚪",
  event_seat:    "💺",
  local_parking: "🅿️",
  lightbulb:     "💡",
  wifi:          "📶",
  shower:        "🚿",
  restaurant:    "🍽️",
  sports_soccer: "⚽",
};

function FeatureCard({ feature, selected, onToggle, index }) {
  const emoji = ICON_EMOJI[feature.icon] || "⭐";

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.04, duration: 0.25, ease: "easeOut" }}
      onClick={() => onToggle(feature.id)}
      style={{
        display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8,
        padding: "14px 14px",
        borderRadius: 12, border: `1px solid ${selected ? "rgba(22,199,90,0.3)" : C.border}`,
        background: selected ? "rgba(22,199,90,0.08)" : "rgba(255,255,255,0.02)",
        cursor: "pointer", textAlign: "left", position: "relative", overflow: "hidden",
        transition: "all 0.2s ease",
        boxShadow: selected ? "0 0 0 1px rgba(22,199,90,0.15) inset, 0 4px 16px rgba(22,199,90,0.08)" : "none",
        fontFamily: C.font,
        width: "100%",
      }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
    >
      {/* selected check */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{   scale: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
            style={{
              position: "absolute", top: 8, right: 8,
              width: 20, height: 20, borderRadius: "50%",
              background: C.green,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <Check size={11} style={{ color: "#021a0a" }} strokeWidth={3} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* icon */}
      <div style={{
        width: 36, height: 36, borderRadius: 9,
        background: selected ? "rgba(22,199,90,0.15)" : "rgba(255,255,255,0.05)",
        border: `1px solid ${selected ? "rgba(22,199,90,0.25)" : "rgba(255,255,255,0.07)"}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 18, transition: "all 0.2s",
      }}>
        {/* try Material Icons first, fallback to emoji */}
        <span className="material-icons" style={{
          fontSize: 18,
          color: selected ? C.green : C.muted,
          display: feature.icon ? "inline" : "none",
        }}>
          {feature.icon}
        </span>
        {!feature.icon && <span>{emoji}</span>}
      </div>

      <p style={{
        margin: 0, fontSize: 12, fontWeight: selected ? 600 : 400,
        color: selected ? C.text : C.muted,
        lineHeight: 1.3, transition: "color 0.2s",
        paddingRight: 16,
      }}>
        {feature.name}
      </p>
    </motion.button>
  );
}

function EditFeatures({ data }) {
  const { data: allFeatures = [], isLoading } = useGetFeatursQuery();
  const [editFeatures, { isLoading: isSaving }] = useEditFeaturesMutation();
  const toast = useToast();

  const stadiumFeatureIds = useMemo(() => {
    return data?.stadiumfeatures?.map(f => {
      const match = allFeatures.find(af => af.name.toLowerCase() === f.name.toLowerCase());
      return match?.id;
    }).filter(Boolean) || [];
  }, [data, allFeatures]);

  const [selected, setSelected] = useState([]);

  useEffect(() => { setSelected(stadiumFeatureIds); }, [stadiumFeatureIds]);

  const toggleFeature = (id) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleSave = async () => {
    try {
      const res = await editFeatures({ newFeatures: selected, stadiumId: data.id }).unwrap();
      if (res.status === "success") {
        const added   = allFeatures.filter(f => res.added?.includes(f.id)).map(f => f.name);
        const removed = allFeatures.filter(f => res.removed?.includes(f.id)).map(f => f.name);
        const parts   = [];
        if (added.length)   parts.push(`Added: ${added.join(", ")}`);
        if (removed.length) parts.push(`Removed: ${removed.join(", ")}`);
        const msg = parts.length ? parts.join(" · ") : "No changes made.";
        toast.success("Features updated", msg);
      }
    } catch (err) {
      toast.error("Update failed", err?.data?.message || "Failed to update features.");
    }
  };

  if (isLoading) return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, padding: 20, color: C.muted, fontFamily: C.font, fontSize: 13 }}>
      <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Loading features…
    </div>
  );

  const changed = JSON.stringify([...selected].sort()) !== JSON.stringify([...stadiumFeatureIds].sort());

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        background: "#0f1520", borderRadius: 14,
        border: `1px solid ${C.border}`, overflow: "hidden",
        fontFamily: C.font, marginTop: 16,
      }}
    >
      {/* Header */}
      <div style={{
        padding: "16px 20px", borderBottom: `1px solid ${C.border}`,
        display: "flex", alignItems: "center", gap: 10,
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: "rgba(22,199,90,0.1)", border: "1px solid rgba(22,199,90,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Sparkles size={15} style={{ color: C.green }} />
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: C.text }}>Stadium Features</p>
          <p style={{ margin: 0, fontSize: 11, color: C.muted }}>
            {selected.length} of {allFeatures.length} selected
          </p>
        </div>

        {changed && (
          <motion.span
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              fontSize: 10, fontWeight: 600, letterSpacing: "0.06em",
              textTransform: "uppercase", padding: "3px 8px", borderRadius: 20,
              background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.25)",
              color: "#f59e0b",
            }}
          >
            Unsaved changes
          </motion.span>
        )}
      </div>

      {/* Grid */}
      <div style={{
        padding: 16,
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
        gap: 10,
      }}>
        {allFeatures.map((feature, i) => (
          <FeatureCard
            key={feature.id}
            feature={feature}
            selected={selected.includes(feature.id)}
            onToggle={toggleFeature}
            index={i}
          />
        ))}
      </div>

      {/* Footer */}
      <div style={{ padding: "14px 20px", borderTop: `1px solid ${C.border}` }}>
        <button
          onClick={handleSave}
          disabled={isSaving}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "10px 20px", borderRadius: 9, border: "none",
            background: isSaving ? "rgba(22,199,90,0.4)" : "linear-gradient(135deg, #16c75a, #12a84c)",
            color: "#021a0a", cursor: isSaving ? "not-allowed" : "pointer",
            fontFamily: C.font, fontWeight: 600, fontSize: 13,
            boxShadow: isSaving ? "none" : "0 4px 16px rgba(22,199,90,0.28)",
            transition: "all 0.18s",
          }}
        >
          {isSaving
            ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Saving…</>
            : <><Save size={14} /> Save Features</>}
        </button>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </motion.div>
  );
}

export default EditFeatures;