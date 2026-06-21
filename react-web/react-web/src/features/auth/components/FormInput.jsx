import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const FormInput = ({
  type = "text",
  name,
  placeholder,
  value,
  onChange,
  icon: Icon,
  error,
  label,
  autoComplete,
}) => {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";
  const inputType = isPassword ? (showPassword ? "text" : "password") : type;
  const hasValue = value && value.length > 0;

  return (
    <div className="relative w-full">
      {label && (
        <label className="block text-xs font-semibold tracking-widest uppercase mb-2"
          style={{ color: focused ? "#16c75a" : "#4a5d70", transition: "color 0.2s" }}>
          {label}
        </label>
      )}

      <div
        className="relative flex items-center rounded-xl overflow-hidden"
        style={{
          background: focused ? "rgba(22,199,90,0.04)" : "rgba(255,255,255,0.03)",
          border: `1.5px solid ${error ? "#ef4444" : focused ? "#16c75a" : "rgba(255,255,255,0.08)"}`,
          transition: "all 0.25s ease",
          boxShadow: focused ? "0 0 0 4px rgba(22,199,90,0.08)" : "none",
        }}
      >
        {Icon && (
          <div className="pl-4 pr-2 flex items-center pointer-events-none">
            <Icon
              size={16}
              style={{ color: focused ? "#16c75a" : "#4a5d70", transition: "color 0.2s" }}
            />
          </div>
        )}

        <input
          type={inputType}
          name={name}
          value={value}
          onChange={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full py-4 pr-4 text-sm bg-transparent outline-none placeholder-opacity-40"
          style={{
            color: "#e8f0fe",
            paddingLeft: Icon ? "4px" : "16px",
            fontFamily: "'Geist Variable', sans-serif",
            letterSpacing: "0.01em",
          }}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="pr-4 pl-2 flex items-center opacity-50 hover:opacity-100 transition-opacity"
            tabIndex={-1}
          >
            {showPassword
              ? <EyeOff size={16} style={{ color: "#8899aa" }} />
              : <Eye size={16} style={{ color: "#8899aa" }} />}
          </button>
        )}

        {/* Active underline accent */}
        <motion.div
          className="absolute bottom-0 left-0 h-0.5 rounded-full"
          style={{ background: "linear-gradient(90deg, #16c75a, #0ea5e9)" }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: focused ? 1 : 0, opacity: focused ? 1 : 0 }}
          style2={{ transformOrigin: "left" }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        />
      </div>

      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="mt-1.5 text-xs"
            style={{ color: "#ef4444", fontFamily: "'Geist Variable', sans-serif" }}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FormInput;