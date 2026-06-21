import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
} from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const THEME = {
  success: {
    icon: "#16c75a",
    border: "rgba(22,199,90,0.25)",
    bg: "rgba(22,199,90,0.08)",
    label: "#16c75a",
  },
  error: {
    icon: "#ef4444",
    border: "rgba(239,68,68,0.3)",
    bg: "rgba(239,68,68,0.08)",
    label: "#ef4444",
  },
  warning: {
    icon: "#f59e0b",
    border: "rgba(245,158,11,0.3)",
    bg: "rgba(245,158,11,0.08)",
    label: "#f59e0b",
  },
  info: {
    icon: "#0ea5e9",
    border: "rgba(14,165,233,0.3)",
    bg: "rgba(14,165,233,0.08)",
    label: "#0ea5e9",
  },
};

function ToastItem({ toast, onDismiss }) {
  const Icon = ICONS[toast.type] || Info;
  const theme = THEME[toast.type] || THEME.info;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 60, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 60, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 380, damping: 32 }}
      onClick={() => {
        toast.onClick?.();
        onDismiss(toast.id);
      }}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        padding: "14px 16px",
        borderRadius: 12,
        background: "rgba(10,14,22,0.96)",
        border: `1px solid ${theme.border}`,
        boxShadow:
          "0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03) inset",
        backdropFilter: "blur(20px)",
        width: 340,
        maxWidth: "calc(100vw - 40px)",
        cursor: toast.onClick ? "pointer" : "default",
        position: "relative",
        overflow: "hidden",
        fontFamily: "'Geist Variable', sans-serif",
      }}
    >
      {/* accent */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 3,
          background: theme.icon,
        }}
      />

      {/* progress */}
      <motion.div
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{
          duration: (toast.duration || 4000) / 1000,
          ease: "linear",
        }}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 2,
          background: theme.icon,
          opacity: 0.3,
          transformOrigin: "left",
        }}
      />

      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: theme.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Icon size={16} style={{ color: theme.icon }} />
      </div>

      <div style={{ flex: 1 }}>
        <p
          style={{
            margin: 0,
            fontSize: 13,
            fontWeight: 600,
            color: theme.label,
          }}
        >
          {toast.title}
        </p>

        {toast.message && (
          <p
            style={{
              margin: "4px 0 0",
              fontSize: 12,
              color: "#8899aa",
            }}
          >
            {toast.message}
          </p>
        )}
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onDismiss(toast.id);
        }}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "#3d5166",
        }}
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type, title, message, duration = 4000, onClick }) => {
      const id = ++counter.current;

      setToasts((prev) => [
        ...prev,
        { id, type, title, message, duration, onClick },
      ]);

      setTimeout(() => dismiss(id), duration);

      return id;
    },
    [dismiss]
  );

  const toast = {
    success: (title, message, duration, onClick) =>
      showToast({ type: "success", title, message, duration, onClick }),

    error: (title, message, duration, onClick) =>
      showToast({ type: "error", title, message, duration, onClick }),

    warning: (title, message, duration, onClick) =>
      showToast({ type: "warning", title, message, duration, onClick }),

    info: (title, message, duration, onClick) =>
      showToast({ type: "info", title, message, duration, onClick }),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {createPortal(
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            pointerEvents: "none",
          }}
        >
          <AnimatePresence mode="popLayout">
            {toasts.map((t) => (
              <div key={t.id} style={{ pointerEvents: "auto" }}>
                <ToastItem toast={t} onDismiss={dismiss} />
              </div>
            ))}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}