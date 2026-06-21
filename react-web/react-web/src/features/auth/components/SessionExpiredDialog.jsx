import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShieldAlert, LogIn, LockKeyhole } from "lucide-react";

export default function SessionExpiredDialog({ open, onLogin }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 backdrop-blur-xl px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="relative w-full max-w-2xl overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-br from-zinc-950 via-black to-zinc-900 shadow-[0_0_80px_rgba(255,255,255,0.06)]"
          >
            {/* Premium top glow */}
            <div className="h-1.5 w-full bg-gradient-to-r from-transparent via-white/50 to-transparent" />

            <div className="relative px-10 py-14 md:px-16 md:py-16">
              {/* Background accents */}
              <div className="absolute top-0 left-0 h-40 w-40 rounded-full bg-white/5 blur-3xl" />
              <div className="absolute bottom-0 right-0 h-48 w-48 rounded-full bg-white/5 blur-3xl" />

              {/* Header Icon */}
              <div className="relative flex justify-center mb-8">
                <div className="flex h-28 w-28 items-center justify-center rounded-full border border-white/10 bg-white/5 shadow-[0_0_35px_rgba(255,255,255,0.08)]">
                  <ShieldAlert className="h-14 w-14 text-white" />
                </div>
              </div>

              {/* Heading */}
              <div className="relative text-center">
                <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-white">
                  Session Expired
                </h2>

                <p className="mt-5 text-lg md:text-xl leading-relaxed text-zinc-400 max-w-2xl mx-auto">
                  Your secure authentication session has ended due to inactivity
                  or security verification.
                  <br className="hidden md:block" />
                  Please log in again to continue accessing your dashboard.
                </p>
              </div>

              {/* Security Badge */}
              <div className="mt-8 flex justify-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm text-zinc-300">
                  <LockKeyhole className="h-4 w-4" />
                  Security Re-Authentication Required
                </div>
              </div>

              {/* Action Button */}
              <motion.button
                onClick={onLogin}
                whileHover={{ scale: 1.025 }}
                whileTap={{ scale: 0.98 }}
                className="mt-12 flex w-full items-center justify-center gap-4 rounded-3xl border border-white/10 bg-white py-5 text-xl font-bold text-black shadow-[0_10px_30px_rgba(255,255,255,0.12)] transition-all duration-300 hover:bg-zinc-200"
              >
                <LogIn className="h-7 w-7" />
                Return to Login
              </motion.button>

              {/* Footer */}
              <div className="mt-8 text-center">
                <span className="text-sm uppercase tracking-[0.35em] text-zinc-600">
                  Protected Access Environment
                </span>
              </div>
            </div>

            {/* Bottom subtle border */}
            <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}