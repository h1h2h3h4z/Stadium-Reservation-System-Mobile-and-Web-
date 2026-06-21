import { motion, AnimatePresence } from "framer-motion";
import { XCircle, X } from "lucide-react";

function ErrorPanel({ error, title = "Something went wrong", onClose }) {
  const message =
    typeof error === "string"
      ? error
      : error?.data?.message || error?.error || "Unexpected error occurred";

  return (
    <AnimatePresence>
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -8, height: 0 }}
          animate={{ opacity: 1, y: 0,  height: "auto" }}
          exit={{    opacity: 0, y: -4, height: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          style={{ overflow: "hidden", margin: "10px 0" }}
        >
          <div style={{
            display: "flex", alignItems: "flex-start", gap: 12,
            padding: "13px 15px",
            borderRadius: 10,
            background: "rgba(239,68,68,0.07)",
            border: "1px solid rgba(239,68,68,0.22)",
            fontFamily: "'Geist Variable', sans-serif",
          }}>
            {/* icon */}
            <div style={{
              width: 30, height: 30, borderRadius: 7, flexShrink: 0,
              background: "rgba(239,68,68,0.1)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <XCircle size={15} style={{ color: "#ef4444" }} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: "#f87171" }}>
                {title}
              </p>
              <p style={{ margin: "3px 0 0", fontSize: 12, color: "#8899aa", lineHeight: 1.5 }}>
                {message}
              </p>
            </div>

            {onClose && (
              <button
                onClick={onClose}
                style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: "#5a3535", padding: 2, borderRadius: 4,
                  display: "flex", alignItems: "center",
                  transition: "color 0.15s",
                }}
                onMouseEnter={e => e.currentTarget.style.color = "#ef4444"}
                onMouseLeave={e => e.currentTarget.style.color = "#5a3535"}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default ErrorPanel;