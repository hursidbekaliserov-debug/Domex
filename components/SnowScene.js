"use client";

import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "domex-snow-active";
const CYCLE_MS = 58_000;
const BUCKET_PX = 8;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * clamp01(t);

/**
 * Pre-renders a 6-pointed crystalline snowflake sprite onto an offscreen canvas
 * so the 60fps loop only does fast drawImage calls with zero lag.
 */
function createFlakeSprite(radius) {
  const size = Math.ceil(radius * 2 + 6);
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  const cx = size / 2;
  ctx.translate(cx, cx);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
  ctx.lineWidth = Math.max(1.1, radius * 0.16);
  ctx.lineCap = "round";

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    const b1 = radius * 0.48;
    const b2 = radius * 0.76;
    ctx.moveTo(0, -b1);
    ctx.lineTo(-radius * 0.28, -b1 - radius * 0.22);
    ctx.moveTo(0, -b1);
    ctx.lineTo(radius * 0.28, -b1 - radius * 0.22);
    ctx.moveTo(0, -b2);
    ctx.lineTo(-radius * 0.18, -b2 - radius * 0.15);
    ctx.moveTo(0, -b2);
    ctx.lineTo(radius * 0.18, -b2 - radius * 0.15);
    ctx.stroke();
  }
  return c;
}

/**
 * Zero-lag 60fps winter overlay:
 * - Pre-rendered 6-pointed crystal snowflakes (no React re-renders in RAF)
 * - Fuller, uneven snowdrifts along the bottom
 * - Realistic snowplow truck, kids building a snowman, street cleaner, and winter fox
 * - Snowman stays standing until the street cleaner's shovel reaches it
 */
export default function SnowScene() {
  const [active, setActive] = useState(false);
  const canvasRef = useRef(null);

  // Direct DOM refs updated inside RAF (zero React re-renders per frame!)
  const plowRef = useRef(null);
  const cleanerRef = useRef(null);
  const cleanerLegLRef = useRef(null);
  const cleanerLegRRef = useRef(null);
  const cleanerShovelRef = useRef(null);

  const snowmanWrapRef = useRef(null);
  const snowmanMidRef = useRef(null);
  const snowmanTopRef = useRef(null);

  const kid1Ref = useRef(null);
  const kid1LegLRef = useRef(null);
  const kid1LegRRef = useRef(null);
  const kid1ArmRef = useRef(null);

  const kid2Ref = useRef(null);
  const kid2LegLRef = useRef(null);
  const kid2LegRRef = useRef(null);
  const kid2ArmRef = useRef(null);
  const ballRef = useRef(null);

  const foxRef = useRef(null);
  const foxLegBLRef = useRef(null);
  const foxLegBRRef = useRef(null);
  const foxLegFLRef = useRef(null);
  const foxLegFRRef = useRef(null);

  useEffect(() => {
    try {
      setActive(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      // Ignore storage errors.
    }
    const onChange = (e) => setActive(Boolean(e.detail));
    window.addEventListener("domex-snow-change", onChange);
    return () => window.removeEventListener("domex-snow-change", onChange);
  }, []);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const sprites = [createFlakeSprite(5), createFlakeSprite(7.5), createFlakeSprite(10)];

    const makeBuckets = (w) => {
      const n = Math.ceil(w / BUCKET_PX) + 2;
      const heights = new Float32Array(n);
      const maxCap = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        // Uneven natural drift profile: some areas deeper (up to ~44px), some shallow (~14px)
        const wave = Math.sin(i * 0.065) * 11 + Math.cos(i * 0.025) * 8 + Math.sin(i * 0.16) * 5;
        maxCap[i] = Math.max(14, 28 + wave);
        heights[i] = Math.max(4, maxCap[i] * 0.28);
      }
      return { heights, maxCap };
    };

    let { heights: snowH, maxCap } = makeBuckets(width);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const next = makeBuckets(width);
      snowH = next.heights;
      maxCap = next.maxCap;
    };
    window.addEventListener("resize", onResize);

    const count = Math.min(64, Math.max(30, Math.floor(width / 24)));
    const flakes = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      sprite: sprites[idx % sprites.length],
      vy: 0.45 + Math.random() * 0.55,
      vx: -0.2 + Math.random() * 0.4,
      rot: Math.random() * Math.PI * 2,
      vRot: -0.008 + Math.random() * 0.016,
      alpha: 0.55 + Math.random() * 0.4,
      sway: Math.random() * Math.PI * 2,
    }));

    const clearSnowRange = (xStart, xEnd, targetH) => {
      const i0 = Math.max(0, Math.floor(xStart / BUCKET_PX));
      const i1 = Math.min(snowH.length - 1, Math.ceil(xEnd / BUCKET_PX));
      for (let i = i0; i <= i1; i++) {
        if (snowH[i] > targetH) {
          snowH[i] = Math.max(targetH, snowH[i] - 3);
        }
      }
    };

    const start = performance.now();
    let snowmanClearedInCycle = false;
    let lastT = 0;

    const tick = (now) => {
      const cyc = (now - start) % CYCLE_MS;
      const t = cyc / 1000; // [0, 58)
      if (t < lastT) snowmanClearedInCycle = false;
      lastT = t;

      ctx.clearRect(0, 0, width, height);

      // 1. Draw pre-rendered crystal snowflakes and accumulate on ground
      for (const f of flakes) {
        f.sway += 0.01;
        f.rot += f.vRot;
        f.x += f.vx + Math.sin(f.sway) * 0.25;
        f.y += f.vy;

        const bIdx = Math.min(snowH.length - 1, Math.max(0, Math.floor(f.x / BUCKET_PX)));
        if (f.y >= height - snowH[bIdx]) {
          // Visibly pile snow on the ground at landing spot & neighbors
          for (let d = -1; d <= 1; d++) {
            const ni = bIdx + d;
            if (ni >= 0 && ni < snowH.length && snowH[ni] < maxCap[ni]) {
              snowH[ni] = Math.min(maxCap[ni], snowH[ni] + (d === 0 ? 2.2 : 1.3));
            }
          }
          f.y = -16;
          f.x = Math.random() * width;
        }
        if (f.x > width + 16) f.x = -16;
        if (f.x < -16) f.x = width + 16;

        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        const s = f.sprite;
        ctx.drawImage(s, -s.width / 2, -s.height / 2);
        ctx.restore();
      }

      // Smooth snowdrifts gently
      for (let i = 1; i < snowH.length - 1; i++) {
        snowH[i] = snowH[i] * 0.94 + (snowH[i - 1] + snowH[i + 1]) * 0.03;
      }

      // Snowplow clears ground snow (0s..14s)
      const plowVisible = t >= 0 && t <= 14.2;
      const plowX = lerp(-210, width + 210, t / 14);
      if (plowVisible) {
        clearSnowRange(plowX + 125, plowX + 165, 3);
      }

      // Street cleaner clears ground snow (27s..48s)
      const cleanerVisible = t >= 27 && t <= 48.2;
      const cleanerX = lerp(-120, width + 120, (t - 27) / 21);
      if (cleanerVisible) {
        clearSnowRange(cleanerX + 46, cleanerX + 76, 3);
      }

      // Draw dynamic uneven snowbank
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let i = 0; i < snowH.length; i++) {
        ctx.lineTo(i * BUCKET_PX, height - snowH[i]);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, height - 46, 0, height);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      grad.addColorStop(1, "rgba(219, 239, 253, 0.94)");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "rgba(186, 230, 253, 0.9)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // --- Update DOM elements directly (zero React re-render) ---
      if (plowRef.current) {
        plowRef.current.style.display = plowVisible ? "block" : "none";
        if (plowVisible) plowRef.current.style.transform = `translate3d(${plowX}px, 0, 0)`;
      }

      const spotX = Math.round(width * 0.58);
      const kidsVisible = t >= 9 && t <= 29;
      const kidsEnter = clamp01((t - 9) / 5.5);
      const kidsExit = clamp01((t - 23.5) / 5.5);
      const kidsWalking = (t >= 9 && t < 14.5) || (t >= 23.5 && t <= 29);
      const kidsFacingLeft = t < 23.5;
      const kid1X = t < 23.5 ? lerp(width + 60, spotX - 48, kidsEnter) : lerp(spotX - 48, width + 80, kidsExit);
      const kid2X = t < 23.5 ? lerp(width + 104, spotX + 28, kidsEnter) : lerp(spotX + 28, width + 124, kidsExit);
      const kidLeg = kidsWalking ? Math.sin(t * 4.2) * 23 : 0;
      const kidArm = kidsWalking ? -Math.sin(t * 4.2) * 16 : 0;

      if (kid1Ref.current) {
        kid1Ref.current.style.display = kidsVisible ? "block" : "none";
        if (kidsVisible) {
          kid1Ref.current.style.transform = `translate3d(${kid1X}px, 0, 0) scaleX(${kidsFacingLeft ? -1 : 1})`;
          kid1LegLRef.current?.setAttribute("transform", `rotate(${-kidLeg}, 18, 42)`);
          kid1LegRRef.current?.setAttribute("transform", `rotate(${kidLeg}, 24, 42)`);
          kid1ArmRef.current?.setAttribute("transform", `rotate(${kidArm}, 21, 28)`);
        }
      }
      if (kid2Ref.current) {
        kid2Ref.current.style.display = kidsVisible ? "block" : "none";
        if (kidsVisible) {
          kid2Ref.current.style.transform = `translate3d(${kid2X}px, 0, 0) scaleX(${kidsFacingLeft ? -1 : 1})`;
          kid2LegLRef.current?.setAttribute("transform", `rotate(${kidLeg}, 18, 42)`);
          kid2LegRRef.current?.setAttribute("transform", `rotate(${-kidLeg}, 24, 42)`);
          kid2ArmRef.current?.setAttribute("transform", `rotate(${-kidArm}, 21, 28)`);
          if (ballRef.current) {
            const rolling = t >= 9 && t < 14.8;
            ballRef.current.style.display = rolling ? "block" : "none";
            if (rolling) {
              const bSize = 22 * lerp(0.4, 1, (t - 9) / 5.5);
              ballRef.current.style.width = `${bSize}px`;
              ballRef.current.style.height = `${bSize}px`;
            }
          }
        }
      }

      // Snowman stays until street cleaner shovels spotX, then stays cleared until next cycle
      const cleanerHitX = spotX - 24;
      const cleanerAtSnowman = cleanerVisible && cleanerX + 62 >= cleanerHitX;
      const collapse = snowmanClearedInCycle
        ? 1
        : cleanerAtSnowman
          ? clamp01((cleanerX + 62 - cleanerHitX) / 48)
          : 0;
      if (collapse >= 1) snowmanClearedInCycle = true;
      const stage = snowmanClearedInCycle || t < 14 ? 0 : t < 17 ? 1 : t < 20 ? 2 : 3;

      if (snowmanWrapRef.current) {
        snowmanWrapRef.current.style.display = stage > 0 ? "block" : "none";
        if (stage > 0) {
          snowmanWrapRef.current.style.left = `${spotX - 24}px`;
          snowmanWrapRef.current.style.opacity = String(collapse > 0 ? 1 - collapse : 1);
          snowmanWrapRef.current.style.transform = `scaleY(${collapse > 0 ? 1 - collapse * 0.65 : 1})`;
          if (snowmanMidRef.current) snowmanMidRef.current.style.display = stage >= 2 ? "inline" : "none";
          if (snowmanTopRef.current) snowmanTopRef.current.style.display = stage >= 3 ? "inline" : "none";
        }
      }

      if (cleanerRef.current) {
        cleanerRef.current.style.display = cleanerVisible ? "block" : "none";
        if (cleanerVisible) {
          const cLeg = Math.sin(t * 3.8) * 20;
          const sAng = Math.sin(t * 2.5) * 8;
          cleanerRef.current.style.transform = `translate3d(${cleanerX}px, 0, 0)`;
          cleanerLegLRef.current?.setAttribute("transform", `rotate(${-cLeg}, 26, 48)`);
          cleanerLegRRef.current?.setAttribute("transform", `rotate(${cLeg}, 34, 48)`);
          cleanerShovelRef.current?.setAttribute("transform", `rotate(${sAng}, 28, 33)`);
        }
      }

      const foxVisible = t >= 44 && t <= 58;
      if (foxRef.current) {
        foxRef.current.style.display = foxVisible ? "block" : "none";
        if (foxVisible) {
          const foxX = lerp(width + 100, -120, (t - 44) / 13.5);
          const fA = Math.sin(t * 4.8) * 21;
          const fB = -fA;
          foxRef.current.style.transform = `translate3d(${foxX}px, 0, 0)`;
          foxLegBLRef.current?.setAttribute("transform", `rotate(${fB}, 22, 30)`);
          foxLegBRRef.current?.setAttribute("transform", `rotate(${fA}, 41, 30)`);
          foxLegFLRef.current?.setAttribute("transform", `rotate(${fA}, 25, 30)`);
          foxLegFRRef.current?.setAttribute("transform", `rotate(${fB}, 44, 30)`);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      <canvas ref={canvasRef} className="block h-full w-full" />

      <div className="absolute inset-x-0 bottom-0 h-28">
        {/* Snowman */}
        <div ref={snowmanWrapRef} className="absolute bottom-1 hidden origin-bottom">
          <svg width="58" height="80" viewBox="0 0 58 80" fill="none">
            <circle cx="29" cy="62" r="15.5" fill="#ffffff" stroke="#bae6fd" strokeWidth="1.8" />
            <g ref={snowmanMidRef}>
              <circle cx="29" cy="40" r="11.5" fill="#ffffff" stroke="#bae6fd" strokeWidth="1.8" />
              <rect x="20" y="48" width="18" height="4" rx="2" fill="#e11d48" />
              <rect x="32" y="50" width="4" height="9" rx="1.5" fill="#e11d48" />
              <circle cx="29" cy="38" r="1.4" fill="#1e293b" />
              <circle cx="29" cy="43" r="1.4" fill="#1e293b" />
            </g>
            <g ref={snowmanTopRef}>
              <path d="M18 39 L7 31" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M40 39 L51 31" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="29" cy="23" r="8.8" fill="#ffffff" stroke="#bae6fd" strokeWidth="1.8" />
              <circle cx="26" cy="21" r="1.3" fill="#0f172a" />
              <circle cx="32" cy="21" r="1.3" fill="#0f172a" />
              <polygon points="29,23 37,24.5 29,26" fill="#f97316" />
              <rect x="20" y="13.5" width="18" height="2.6" rx="1" fill="#1e293b" />
              <rect x="23" y="5.5" width="12" height="9" rx="1.5" fill="#1e293b" />
            </g>
          </svg>
        </div>

        {/* Kid 1 */}
        <div ref={kid1Ref} className="absolute bottom-1 hidden">
          <svg width="44" height="64" viewBox="0 0 44 64" fill="none">
            <g ref={kid1LegLRef}>
              <rect x="15.5" y="42" width="5" height="16" rx="2.5" fill="#1e3a8a" />
              <ellipse cx="18.5" cy="58.5" rx="4.2" ry="2.3" fill="#0f172a" />
            </g>
            <g ref={kid1LegRRef}>
              <rect x="21.5" y="42" width="5" height="16" rx="2.5" fill="#1e3a8a" />
              <ellipse cx="24.5" cy="58.5" rx="4.2" ry="2.3" fill="#0f172a" />
            </g>
            <rect x="11" y="24" width="20" height="20" rx="6" fill="#dc2626" />
            <rect x="12" y="23" width="18" height="4" rx="2" fill="#f8fafc" />
            <g ref={kid1ArmRef}>
              <path d="M21 28 L33 33" stroke="#b91c1c" strokeWidth="5" strokeLinecap="round" />
              <circle cx="33.5" cy="33.5" r="2.6" fill="#f8fafc" />
            </g>
            <circle cx="21" cy="14" r="8" fill="#fed7aa" />
            <path d="M13 13 C13 5 29 5 29 13 Z" fill="#0284c7" />
            <circle cx="21" cy="4.2" r="2.8" fill="#ffffff" />
          </svg>
        </div>

        {/* Kid 2 + Rolling Snowball */}
        <div ref={kid2Ref} className="absolute bottom-1 hidden">
          <svg width="44" height="64" viewBox="0 0 44 64" fill="none">
            <g ref={kid2LegLRef}>
              <rect x="15.5" y="42" width="5" height="16" rx="2.5" fill="#0f172a" />
              <ellipse cx="18.5" cy="58.5" rx="4.2" ry="2.3" fill="#334155" />
            </g>
            <g ref={kid2LegRRef}>
              <rect x="21.5" y="42" width="5" height="16" rx="2.5" fill="#0f172a" />
              <ellipse cx="24.5" cy="58.5" rx="4.2" ry="2.3" fill="#334155" />
            </g>
            <rect x="11" y="24" width="20" height="20" rx="6" fill="#059669" />
            <rect x="12" y="23" width="18" height="4" rx="2" fill="#fde047" />
            <g ref={kid2ArmRef}>
              <path d="M21 28 L34 33" stroke="#047857" strokeWidth="5" strokeLinecap="round" />
              <circle cx="34.5" cy="33.5" r="2.6" fill="#fde047" />
            </g>
            <circle cx="21" cy="14" r="8" fill="#fed7aa" />
            <path d="M13 13 C13 5 29 5 29 13 Z" fill="#f59e0b" />
            <circle cx="21" cy="4.2" r="2.8" fill="#ffffff" />
          </svg>
          <div ref={ballRef} className="absolute bottom-0 left-9 hidden rounded-full border border-sky-200 bg-white" />
        </div>

        {/* Street Cleaner */}
        <div ref={cleanerRef} className="absolute bottom-1 left-0 hidden">
          <svg width="96" height="72" viewBox="0 0 96 72" fill="none">
            <g ref={cleanerLegLRef}>
              <rect x="23" y="48" width="6" height="17" rx="3" fill="#1e293b" />
              <ellipse cx="27" cy="65.5" rx="4.6" ry="2.3" fill="#0f172a" />
            </g>
            <g ref={cleanerLegRRef}>
              <rect x="31" y="48" width="6" height="17" rx="3" fill="#1e293b" />
              <ellipse cx="35" cy="65.5" rx="4.6" ry="2.3" fill="#0f172a" />
            </g>
            <rect x="18" y="25" width="22" height="25" rx="6" fill="#0f766e" />
            <rect x="20" y="28" width="18" height="19" rx="4" fill="#f97316" />
            <rect x="20" y="38" width="18" height="3" fill="#fde047" />
            <circle cx="29" cy="15" r="8" fill="#fed7aa" />
            <path d="M21 13 C21 5 37 5 37 13 Z" fill="#1e3a8a" />
            <g ref={cleanerShovelRef}>
              <path d="M28 33 L62 56" stroke="#78350f" strokeWidth="3" strokeLinecap="round" />
              <path d="M58 53 L73 61 L68 66 L54 58 Z" fill="#0284c7" />
            </g>
            <g style={{ animation: "snow-puff 1.6s ease-out infinite" }}>
              <circle cx="74" cy="56" r="3.5" fill="#ffffff" />
              <circle cx="81" cy="51" r="2.5" fill="#e0f2fe" />
            </g>
          </svg>
        </div>

        {/* Realistic Snowplow Truck */}
        <div ref={plowRef} className="absolute bottom-1 left-0 hidden">
          <svg width="176" height="72" viewBox="0 0 176 72" fill="none">
            {/* Flashing beacon */}
            <rect x="108" y="6" width="10" height="6" rx="2.5" fill="#f59e0b" style={{ animation: "beacon-blink 0.8s ease-in-out infinite" }} />
            <circle cx="113" cy="9" r="9" fill="#fbbf24" opacity="0.28" style={{ animation: "beacon-blink 0.8s ease-in-out infinite" }} />
            {/* Snow mound in truck bed */}
            <path d="M16 21 Q44 9 80 21 Z" fill="#ffffff" stroke="#bae6fd" strokeWidth="1.5" />
            {/* Cargo bed */}
            <rect x="12" y="21" width="70" height="27" rx="3.5" fill="#eab308" stroke="#ca8a04" strokeWidth="1.2" />
            <rect x="16" y="26" width="62" height="5" rx="1.5" fill="#ca8a04" />
            <rect x="16" y="34" width="62" height="5" rx="1.5" fill="#ca8a04" />
            {/* Cab */}
            <path d="M84 14 H119 L133 31 V48 H84 V14 Z" fill="#f59e0b" stroke="#d97706" strokeWidth="1.2" />
            {/* Windshield + reflection */}
            <path d="M93 19 H116 L126 31 H93 V19 Z" fill="#bae6fd" />
            <path d="M96 20 H103 L98 30 H93 Z" fill="#ffffff" opacity="0.55" />
            {/* Door handle & side mirror */}
            <rect x="97" y="36" width="6" height="2.2" rx="1" fill="#78350f" />
            <rect x="124" y="25" width="3.5" height="8" rx="1" fill="#334155" />
            {/* Headlight & bumper */}
            <rect x="131" y="38" width="4" height="5" rx="1" fill="#fef08a" />
            <rect x="82" y="44" width="54" height="6" rx="2" fill="#334155" />
            {/* Hydraulic arm & curved steel plow */}
            <path d="M135 42 L149 42" stroke="#475569" strokeWidth="4" />
            <path d="M135 35 L146 39" stroke="#64748b" strokeWidth="2.5" />
            <path d="M146 25 C162 32 164 51 153 59 L144 57 C150 49 150 36 142 29 Z" fill="#ea580c" stroke="#9a3412" strokeWidth="1.6" />
            {/* Snow spray */}
            <circle cx="163" cy="51" r="4.2" fill="#ffffff" />
            <circle cx="168" cy="44" r="2.8" fill="#e0f2fe" />
            <circle cx="159" cy="58" r="3.2" fill="#ffffff" />
            {/* Realistic wheels with rims */}
            <circle cx="34" cy="53" r="10.5" fill="#0f172a" />
            <circle cx="34" cy="53" r="5" fill="#cbd5e1" />
            <circle cx="34" cy="53" r="2" fill="#475569" />
            <circle cx="62" cy="53" r="10.5" fill="#0f172a" />
            <circle cx="62" cy="53" r="5" fill="#cbd5e1" />
            <circle cx="62" cy="53" r="2" fill="#475569" />
            <circle cx="110" cy="53" r="10.5" fill="#0f172a" />
            <circle cx="110" cy="53" r="5" fill="#cbd5e1" />
            <circle cx="110" cy="53" r="2" fill="#475569" />
          </svg>
        </div>

        {/* Realistic Winter Fox */}
        <div ref={foxRef} className="absolute bottom-1 left-0 hidden">
          <svg width="68" height="46" viewBox="0 0 68 46" fill="none">
            <g ref={foxLegBLRef}>
              <rect x="20.5" y="30" width="3.5" height="12.5" rx="1.6" fill="#1e293b" />
            </g>
            <g ref={foxLegBRRef}>
              <rect x="39.5" y="30" width="3.5" height="12.5" rx="1.6" fill="#1e293b" />
            </g>
            {/* Bushy shaded tail */}
            <path d="M45 24 C57 17 65 24 60 32 C55 36 47 32 45 27 Z" fill="#c2410c" />
            <path d="M56 22 C61 23 62 28 58 31 C56 29 55 25 56 22 Z" fill="#ffffff" />
            {/* Sleek body + white chest */}
            <ellipse cx="33" cy="26" rx="14.5" ry="7.8" fill="#ea580c" />
            <ellipse cx="23" cy="27" rx="5.5" ry="4.5" fill="#fff7ed" />
            <g ref={foxLegFLRef}>
              <rect x="23.5" y="30" width="3.5" height="12.5" rx="1.6" fill="#334155" />
            </g>
            <g ref={foxLegFRRef}>
              <rect x="42.5" y="30" width="3.5" height="12.5" rx="1.6" fill="#334155" />
            </g>
            {/* Head, pointed ears, snout */}
            <polygon points="14,16 19,7 23,17" fill="#c2410c" />
            <polygon points="21,16 26,7 29,17" fill="#ea580c" />
            <circle cx="19" cy="21" r="7.2" fill="#ea580c" />
            <polygon points="12,21.5 5,24 14,26" fill="#fff7ed" />
            <circle cx="6" cy="23.8" r="1.5" fill="#0f172a" />
            <circle cx="16" cy="19.5" r="1.3" fill="#0f172a" />
          </svg>
        </div>
      </div>
    </div>
  );
}
