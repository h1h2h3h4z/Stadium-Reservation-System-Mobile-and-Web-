import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Clock, Save, Loader2 } from "lucide-react";
import { useEditAdminStadiumTimeMutation } from "./stadiumApi";
import { useToast } from "@/Toast/ToastProvider";
import ErrorPanel from "./ErrorPanel";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];

const C = {
  bg:     "#0b0f18",
  card:   "#0f1520",
  border: "rgba(255,255,255,0.07)",
  green:  "#16c75a",
  muted:  "#3d5166",
  text:   "#dde8f5",
  font:   "'Geist Variable', sans-serif",
};

/* ── Styled toggle switch ── */
function Toggle({ checked, onChange }) {
  return (
    <div
      onClick={onChange}
      style={{
        width: 38, height: 21, borderRadius: 12, cursor: "pointer",
        background: checked ? C.green : "rgba(255,255,255,0.08)",
        border: `1px solid ${checked ? C.green : "rgba(255,255,255,0.12)"}`,
        position: "relative", flexShrink: 0,
        transition: "all 0.22s ease",
        boxShadow: checked ? "0 0 10px rgba(22,199,90,0.35)" : "none",
      }}
    >
      <motion.div
        animate={{ x: checked ? 19 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        style={{
          position: "absolute", top: 2, width: 15, height: 15,
          borderRadius: "50%", background: "white",
          boxShadow: "0 1px 4px rgba(0,0,0,0.4)",
        }}
      />
    </div>
  );
}

/* ── Time input ── */
function TimeInput({ value, onChange, disabled }) {
  const [focused, setFocused] = useState(false);
  return (
    <input
      type="time"
      value={value}
      onChange={onChange}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        padding: "8px 12px",
        borderRadius: 8,
        border: `1px solid ${disabled ? "rgba(255,255,255,0.05)" : focused ? C.green : "rgba(255,255,255,0.1)"}`,
        background: disabled ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.04)",
        color: disabled ? C.muted : C.text,
        fontFamily: C.font, fontSize: 13,
        outline: "none", cursor: disabled ? "not-allowed" : "text",
        transition: "all 0.18s",
        boxShadow: focused && !disabled ? "0 0 0 3px rgba(22,199,90,0.1)" : "none",
        minWidth: 110,
      }}
    />
  );
}

function StadiumAvailabilityEditor({ data }) {
  const [schedule, setSchedule] = useState({});
  const [error, setError] = useState("");
  const [editAdminStadiumTime, { isLoading }] = useEditAdminStadiumTimeMutation();
  const toast = useToast();

  useEffect(() => {
    if (!data) return;
    const map = {};
    data.availability.forEach(a => {
      map[a.day] = { openTime: a.openTime || a.open_time, closeTime: a.closeTime || a.close_time, closed: false };
    });
    DAYS.forEach(day => {
      if (!map[day]) map[day] = { openTime: "", closeTime: "", closed: true };
    });
    setSchedule(map);
  }, [data]);

  const updateTime  = (day, field, val) => setSchedule(p => ({ ...p, [day]: { ...p[day], [field]: val } }));
  const toggleDay   = (day)             => setSchedule(p => ({ ...p, [day]: { ...p[day], closed: !p[day].closed } }));

  const validate = () => {
    const errs = [];
    DAYS.forEach(day => {
      const d = schedule[day];
      if (!d || d.closed) return;
      if (!d.openTime || !d.closeTime) errs.push(`${day}: missing times`);
      else if (d.openTime >= d.closeTime) errs.push(`${day}: open must be before close`);
    });
    return errs;
  };

  const handleSave = async () => {
    setError("");
    const errs = validate();
    if (errs.length) { setError(errs.join(" · ")); return; }
    try {
      await editAdminStadiumTime({ dataTimes: schedule, stadiumID: data.id }).unwrap();
      toast.success("Schedule saved", "Availability has been updated successfully.");
    } catch (err) {
      const msg = err?.data?.message || err?.data?.error || "Failed to update schedule.";
      setError(msg);
      toast.error("Save failed", msg);
    }
  };

  if (!Object.keys(schedule).length) return (
    <div style={{ textAlign: "center", padding: 40, color: C.muted, fontFamily: C.font }}>
      Loading schedule…
    </div>
  );

  const openDays   = DAYS.filter(d => schedule[d] && !schedule[d].closed).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        background: C.card, borderRadius: 14,
        border: `1px solid ${C.border}`,
        overflow: "hidden", fontFamily: C.font,
        marginTop: 16,
      }}
    >
      {/* Header */}
      <div style={{
        padding: "16px 20px",
        borderBottom: `1px solid ${C.border}`,
        display: "flex", alignItems: "center", gap: 10,
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: "rgba(22,199,90,0.1)", border: "1px solid rgba(22,199,90,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Clock size={15} style={{ color: C.green }} />
        </div>
        <div>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: C.text }}>Availability Editor</p>
          <p style={{ margin: 0, fontSize: 11, color: C.muted }}>{openDays} of 7 days open</p>
        </div>

        {/* Mini progress */}
        <div style={{ marginLeft: "auto", display: "flex", gap: 3 }}>
          {DAYS.map(d => (
            <div key={d} style={{
              width: 5, height: 18, borderRadius: 3,
              background: schedule[d]?.closed ? "rgba(255,255,255,0.06)" : C.green,
              opacity: schedule[d]?.closed ? 1 : 0.85,
              transition: "background 0.2s",
            }} title={d} />
          ))}
        </div>
      </div>

      {/* Day rows */}
      <div style={{ padding: "8px 0" }}>
        {DAYS.map((day, i) => {
          const d = schedule[day];
          if (!d) return null;
          const isOpen = !d.closed;

          return (
            <motion.div
              key={day}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04, duration: 0.25 }}
              style={{
                display: "flex", alignItems: "center",
                gap: 14, padding: "10px 20px",
                borderBottom: i < 6 ? `1px solid rgba(255,255,255,0.04)` : "none",
                background: isOpen ? "rgba(22,199,90,0.02)" : "transparent",
                transition: "background 0.2s",
              }}
            >
              {/* Day name */}
              <div style={{ width: 90, flexShrink: 0 }}>
                <p style={{
                  margin: 0, fontSize: 13,
                  fontWeight: isOpen ? 600 : 400,
                  color: isOpen ? C.text : C.muted,
                  transition: "color 0.2s",
                }}>
                  {day.slice(0, 3)}
                  <span style={{ fontWeight: 400, opacity: 0.5 }}>{day.slice(3)}</span>
                </p>
              </div>

              {/* Toggle */}
              <Toggle checked={isOpen} onChange={() => toggleDay(day)} />

              {/* Status / time inputs */}
              {isOpen ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, flexWrap: "wrap" }}>
                  <TimeInput
                    value={d.openTime}
                    onChange={e => updateTime(day, "openTime", e.target.value)}
                    disabled={false}
                  />
                  <span style={{ color: C.muted, fontSize: 12 }}>→</span>
                  <TimeInput
                    value={d.closeTime}
                    onChange={e => updateTime(day, "closeTime", e.target.value)}
                    disabled={false}
                  />
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: 12, color: C.muted, flex: 1, fontStyle: "italic" }}>
                  Closed
                </p>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{ padding: "14px 20px", borderTop: `1px solid ${C.border}` }}>
        <ErrorPanel error={error} onClose={() => setError("")} />

        <button
          onClick={handleSave}
          disabled={isLoading}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "10px 20px", borderRadius: 9, border: "none",
            background: isLoading ? "rgba(22,199,90,0.4)" : "linear-gradient(135deg, #16c75a, #12a84c)",
            color: "#021a0a", cursor: isLoading ? "not-allowed" : "pointer",
            fontFamily: C.font, fontWeight: 600, fontSize: 13,
            boxShadow: isLoading ? "none" : "0 4px 16px rgba(22,199,90,0.28)",
            transition: "all 0.18s",
          }}
        >
          {isLoading
            ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Saving…</>
            : <><Save size={14} /> Save Schedule</>}
        </button>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </motion.div>
  );
}

export default StadiumAvailabilityEditor;