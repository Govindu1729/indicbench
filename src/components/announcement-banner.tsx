"use client";

import { useState, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

const BANNER_KEY = "indicbench-announcement-dismissed-v3";
const BANNER_TEXT =
  "IndicBench v2.1 — 17 benchmarks across 5 Indian domains, with live model evaluation and public API keys.";

export function AnnouncementBanner() {
  const [locallyDismissed, setLocallyDismissed] = useState(false);

  // Use useSyncExternalStore to read localStorage without setState-in-effect
  const storedDismissed = useSyncExternalStore(
    (callback) => {
      window.addEventListener("storage", callback);
      return () => window.removeEventListener("storage", callback);
    },
    () => localStorage.getItem(BANNER_KEY) === "true",
    () => true, // server snapshot
  );

  const isDismissed = storedDismissed || locallyDismissed;

  const handleDismiss = () => {
    localStorage.setItem(BANNER_KEY, "true");
    setLocallyDismissed(true);
  };

  return (
    <AnimatePresence>
      {!isDismissed && (
        <motion.div
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="relative z-[60] w-full"
        >
          {/* Thin saffron-to-green accent line — restrained, no shimmer */}
          <div className="h-[2px] w-full bg-gradient-to-r from-[#f59e0b] via-[#f5f5f7]/60 to-[#10b981]" />

          <div className="relative flex items-center justify-center gap-3 h-9 px-4 text-[13px] font-medium text-[#f5f5f7] bg-[rgba(17,17,24,0.9)] backdrop-blur-sm">
            <span className="hidden sm:inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#f59e0b] bg-[rgba(245,158,11,0.1)] border border-[rgba(245,158,11,0.25)]">
              v2.1
            </span>
            <span className="truncate">{BANNER_TEXT}</span>
            <button
              onClick={handleDismiss}
              className="ml-1 inline-flex items-center justify-center h-5 w-5 rounded-full text-[#8b8b9e] hover:text-[#f5f5f7] hover:bg-[rgba(255,255,255,0.08)] transition-colors shrink-0"
              aria-label="Dismiss announcement"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
