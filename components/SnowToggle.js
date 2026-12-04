"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "domex-snow-active";

function SnowflakeIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93 4.93 19.07" />
      <path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5M4.5 9.5 7 12l-2.5 2.5M19.5 9.5 17 12l2.5 2.5" />
    </svg>
  );
}

/**
 * Header button that toggles the global winter snow & street-clearing scene.
 */
export default function SnowToggle() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    try {
      setActive(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // Ignore storage access errors in restricted contexts.
    }
  }, []);

  const toggle = () => {
    const next = !active;
    setActive(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage access errors.
    }
    window.dispatchEvent(new CustomEvent("domex-snow-change", { detail: next }));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={active}
      title={active ? "Qorni o'chirish" : "Qor yog'dirish"}
      aria-label={active ? "Qorni o'chirish" : "Qor yog'dirish"}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all ${
        active
          ? "border-sky-500 bg-sky-500 text-white shadow-md shadow-sky-500/30"
          : "border-sky-200 bg-sky-50 text-sky-600 hover:bg-sky-100"
      }`}
    >
      <SnowflakeIcon className={`h-5 w-5 ${active ? "animate-spin" : ""}`} style={active ? { animationDuration: "8s" } : undefined} />
    </button>
  );
}

