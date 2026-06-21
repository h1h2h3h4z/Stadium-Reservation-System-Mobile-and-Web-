import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, Phone, ArrowRight, ChevronLeft } from "lucide-react";
import Spinner from "react-bootstrap/Spinner";
import { signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "../../app/firebase";
import { useLoginMutation, useLoginwithgoogleMutation, useLoginwithgoogleandphoneMutation } from "./authApi";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { setCredentials } from "./authSlice";
import FormInput from "./components/FormInput";

/* ─── tiny helpers ─── */
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
    <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
    <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
    <path d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332z" fill="#FBBC05"/>
    <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
  </svg>
);

/* ─── pitch grid background (pure CSS) ─── */
const PitchBackground = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none">
    {/* Base gradient */}
    <div className="absolute inset-0" style={{
      background: "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(22,199,90,0.12) 0%, transparent 70%)",
    }} />
    {/* Grid lines */}
    <div className="absolute inset-0 opacity-[0.04]" style={{
      backgroundImage: `
        linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)
      `,
      backgroundSize: "64px 64px",
    }} />
    {/* Center circle hint */}
    <div className="absolute" style={{
      width: "600px", height: "600px",
      borderRadius: "50%",
      border: "1px solid rgba(22,199,90,0.06)",
      top: "50%", left: "50%",
      transform: "translate(-50%, -50%)",
    }} />
    <div className="absolute" style={{
      width: "320px", height: "320px",
      borderRadius: "50%",
      border: "1px solid rgba(22,199,90,0.04)",
      top: "50%", left: "50%",
      transform: "translate(-50%, -50%)",
    }} />
    {/* Noise grain overlay */}
    <div className="absolute inset-0 opacity-[0.025]" style={{
      backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
    }} />
  </div>
);

/* ─── animated card wrapper ─── */
const slideVariants = {
  enter: (dir) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
};

/* ══════════════ MAIN COMPONENT ══════════════ */
const LoginPage = () => {
  const [login, { isLoading }] = useLoginMutation();
  const [loginwithgoogle, { isLoading: isLoadingGoogle }] = useLoginwithgoogleMutation();
  const [loginwithgoogleandphone, { isLoading: isLoadingPhone }] = useLoginwithgoogleandphoneMutation();

  const [userData, setUserData] = useState({ email: "", password: "" });
  const [userphone, setUserPhone] = useState("");
  const [googleUserData, setGoogleUserData] = useState({ name: "", email: "" });
  const [error, setError] = useState(null);
  const [showPhoneInput, setShowPhoneInput] = useState(false);
  const [direction, setDirection] = useState(1);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleChange = (e) =>
    setUserData({ ...userData, [e.target.name]: e.target.value });

  /* ── email/password login ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const response = await login(userData).unwrap();
      if (response.status === "success") {
        dispatch(setCredentials(response.token));
        navigate("/");
      }
    } catch (err) {
      setError(err?.data?.message || err?.data?.error || "Login failed. Please try again.");
    }
  };

  /* ── google login ── */
  const handleGoogleLogin = async () => {
    try {
      setError(null);
      await signOut(auth);
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const token = await user.getIdToken();
      const response = await loginwithgoogle(token).unwrap();

      setGoogleUserData({ name: user.displayName, email: user.email });

      if (response.status === "success" && response.message === "Please enter phone number") {
        setDirection(1);
        setShowPhoneInput(true);
        return;
      }
      dispatch(setCredentials(response.token));
      navigate("/");
    } catch (error) {
      setError(error?.data?.message || "Google login failed.");
    }
  };

  /* ── phone submit ── */
  const handleLoginPhone = async () => {
    try {
      setError(null);
      if (!userphone || !googleUserData.name || !googleUserData.email) {
        setError("Phone number is required.");
        return;
      }
      const response = await loginwithgoogleandphone({
        name: googleUserData.name,
        email: googleUserData.email,
        phone: userphone,
      }).unwrap();
      if (response.status === "success") {
        dispatch(setCredentials(response.token));
        navigate("/");
      }
    } catch (error) {
      setError(error?.data?.message || error?.data?.error || "Login failed. Please try again.");
    }
  };

  const goBack = () => {
    setDirection(-1);
    setShowPhoneInput(false);
    setError(null);
    setUserPhone("");
  };

  const anyLoading = isLoading || isLoadingGoogle || isLoadingPhone;

  /* ──────────────────────────── RENDER ──────────────────────────── */
  return (
    <div
      className="min-h-screen w-full flex items-center justify-center relative"
      style={{ background: "#080b10", fontFamily: "'Geist Variable', sans-serif" }}
    >
      <PitchBackground />

      {/* ── Card ── */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        {/* card shell */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: "rgba(10, 14, 20, 0.92)",
            border: "1px solid rgba(255,255,255,0.07)",
            boxShadow: "0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(22,199,90,0.04) inset",
            backdropFilter: "blur(20px)",
          }}
        >
          {/* top accent bar */}
          <div className="h-0.5 w-full" style={{
            background: "linear-gradient(90deg, transparent, #16c75a 40%, #0ea5e9 80%, transparent)",
          }} />

          <div className="p-8 md:p-10">

            {/* ── Brand ── */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.4 }}
              className="mb-8 text-center"
            >
              {/* Logo icon */}
              <div className="flex items-center justify-center mb-4">
                <div
                  className="flex items-center justify-center rounded-2xl"
                  style={{
                    width: 52, height: 52,
                    background: "linear-gradient(135deg, rgba(22,199,90,0.2), rgba(14,165,233,0.1))",
                    border: "1px solid rgba(22,199,90,0.25)",
                    boxShadow: "0 0 24px rgba(22,199,90,0.12)",
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                    <path d="M3 6C3 4.34 4.34 3 6 3h12c1.66 0 3 1.34 3 3v12c0 1.66-1.34 3-3 3H6c-1.66 0-3-1.34-3-3V6z"
                      stroke="#16c75a" strokeWidth="1.5" strokeLinecap="round"/>
                    <circle cx="12" cy="12" r="3" stroke="#16c75a" strokeWidth="1.5"/>
                    <path d="M3 9h18M3 15h18M9 3v18M15 3v18" stroke="#16c75a" strokeWidth="0.75" opacity="0.5"/>
                  </svg>
                </div>
              </div>
              <h1 className="text-xl font-bold tracking-tight" style={{ color: "#f0f6ff", letterSpacing: "-0.02em" }}>
                {showPhoneInput ? "One more step" : "Welcome back"}
              </h1>
              <p className="mt-1 text-sm" style={{ color: "#4a5d70" }}>
                {showPhoneInput
                  ? "Add your phone number to complete setup"
                  : "Sign in to manage your reservations"}
              </p>
            </motion.div>

            {/* ── Sliding panels ── */}
            <div className="relative overflow-hidden" style={{ minHeight: showPhoneInput ? "160px" : "280px" }}>
              <AnimatePresence mode="wait" custom={direction}>

                {/* ── PHONE PANEL ── */}
                {showPhoneInput && (
                  <motion.div
                    key="phone"
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="flex items-center gap-2 mb-6">
                      <button
                        onClick={goBack}
                        className="flex items-center gap-1 text-xs transition-colors"
                        style={{ color: "#4a5d70" }}
                        onMouseEnter={e => e.currentTarget.style.color = "#16c75a"}
                        onMouseLeave={e => e.currentTarget.style.color = "#4a5d70"}
                      >
                        <ChevronLeft size={14} />
                        Back
                      </button>
                      <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.05)" }} />
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{
                        background: "rgba(22,199,90,0.1)",
                        border: "1px solid rgba(22,199,90,0.2)",
                        color: "#16c75a",
                      }}>
                        Google account linked
                      </span>
                    </div>

                    <FormInput
                      type="tel"
                      name="phone"
                      placeholder="+961 XX XXX XXX"
                      value={userphone}
                      onChange={e => setUserPhone(e.target.value)}
                      icon={Phone}
                      label="Phone number"
                    />

                    <button
                      onClick={handleLoginPhone}
                      disabled={anyLoading}
                      className="mt-5 w-full rounded-xl py-3.5 flex items-center justify-center gap-2 font-semibold text-sm transition-all duration-200 active:scale-[0.98]"
                      style={{
                        background: anyLoading
                          ? "rgba(22,199,90,0.4)"
                          : "linear-gradient(135deg, #16c75a, #12a84c)",
                        color: "#021a0a",
                        boxShadow: anyLoading ? "none" : "0 4px 20px rgba(22,199,90,0.3)",
                        letterSpacing: "0.01em",
                      }}
                    >
                      {isLoadingPhone
                        ? <Spinner animation="border" size="sm" style={{ color: "#021a0a" }} />
                        : <><span>Complete sign in</span><ArrowRight size={15} /></>}
                    </button>
                  </motion.div>
                )}

                {/* ── LOGIN PANEL ── */}
                {!showPhoneInput && (
                  <motion.div
                    key="login"
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <FormInput
                        type="email"
                        name="email"
                        placeholder="you@example.com"
                        value={userData.email}
                        onChange={handleChange}
                        icon={Mail}
                        label="Email"
                        autoComplete="email"
                      />
                      <FormInput
                        type="password"
                        name="password"
                        placeholder="••••••••"
                        value={userData.password}
                        onChange={handleChange}
                        icon={Lock}
                        label="Password"
                        autoComplete="current-password"
                      />

                      {/* Forgot password */}
                      <div className="flex justify-end">
                        <button type="button" className="text-xs transition-colors"
                          style={{ color: "#4a5d70" }}
                          onMouseEnter={e => e.currentTarget.style.color = "#16c75a"}
                          onMouseLeave={e => e.currentTarget.style.color = "#4a5d70"}>
                          Forgot password?
                        </button>
                      </div>

                      {/* Submit */}
                      <button
                        type="submit"
                        disabled={anyLoading}
                        className="w-full rounded-xl py-3.5 flex items-center justify-center gap-2 font-semibold text-sm transition-all duration-200 active:scale-[0.98]"
                        style={{
                          background: anyLoading
                            ? "rgba(22,199,90,0.4)"
                            : "linear-gradient(135deg, #16c75a, #12a84c)",
                          color: "#021a0a",
                          boxShadow: anyLoading ? "none" : "0 4px 20px rgba(22,199,90,0.3)",
                          letterSpacing: "0.01em",
                        }}
                      >
                        {isLoading
                          ? <Spinner animation="border" size="sm" style={{ color: "#021a0a" }} />
                          : <><span>Sign in</span><ArrowRight size={15} /></>}
                      </button>
                    </form>

                    {/* Divider */}
                    <div className="flex items-center gap-3 my-5">
                      <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
                      <span className="text-xs" style={{ color: "#2e3d4f" }}>or continue with</span>
                      <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.06)" }} />
                    </div>

                    {/* Google */}
                    <button
                      type="button"
                      onClick={handleGoogleLogin}
                      disabled={anyLoading}
                      className="w-full rounded-xl py-3.5 flex items-center justify-center gap-3 font-medium text-sm transition-all duration-200 active:scale-[0.98]"
                      style={{
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(255,255,255,0.08)",
                        color: "#c8d8e8",
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = "rgba(255,255,255,0.07)";
                        e.currentTarget.style.borderColor = "rgba(255,255,255,0.14)";
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = "rgba(255,255,255,0.04)";
                        e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)";
                      }}
                    >
                      {isLoadingGoogle
                        ? <Spinner animation="border" size="sm" style={{ color: "#c8d8e8" }} />
                        : <><GoogleIcon /><span>Continue with Google</span></>}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* ── Error ── */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: 8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -4, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="mt-4 rounded-xl px-4 py-3 text-sm flex items-start gap-2"
                  style={{
                    background: "rgba(239,68,68,0.08)",
                    border: "1px solid rgba(239,68,68,0.2)",
                    color: "#fca5a5",
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" style={{ marginTop: "1px", flexShrink: 0 }}>
                    <circle cx="8" cy="8" r="7" stroke="#ef4444" strokeWidth="1.5"/>
                    <path d="M8 5v3.5M8 11v.5" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Footer ── */}
            <p className="mt-8 text-center text-xs" style={{ color: "#2e3d4f" }}>
              Don't have an account?{" "}
              <button
                type="button"
                className="transition-colors font-medium"
                style={{ color: "#16c75a" }}
                onClick={() => navigate("/register")}
              >
                Create one
              </button>
            </p>
          </div>
        </div>

        {/* bottom glow */}
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-48 h-8 rounded-full pointer-events-none"
          style={{ background: "rgba(22,199,90,0.12)", filter: "blur(20px)" }} />
      </motion.div>
    </div>
  );
};

export default LoginPage;