"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Search, MapPin, ArrowDown } from "lucide-react";
import { useApp } from "./AppProvider";
import { AppSelect } from "./AppSelect";
import { formatDistanceLabel } from "@/lib/geo";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const HERO_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260818_072341_50851634-bbc3-4c33-9acc-7647d4db44aa.mp4";

const MANIFESTO_WORDS =
  "Great talent already lives two streets away. We replace bloated agency markups and endless feeds with walkable proximity, transparent local rates, and fair visibility for new neighborhood hobbyists.".split(
    " "
  );

const PILLARS = [
  {
    metric: "M1 Proximity",
    title: "Exact Haversine radius.",
    detail:
      "Tune discovery in 0.5 km steps from walkable neighbors to across town—no vague city-wide lists.",
  },
  {
    metric: "M6 Fair Boost",
    title: "20% Top-10 new talent.",
    detail:
      "Rising neighborhood hobbyists with 0–2 reviews hold reserved visibility slots alongside established pros.",
  },
  {
    metric: "M7 Rate Guide",
    title: "Local median benchmarks.",
    detail:
      "See real neighborhood min, median, and agency comparisons before you send a single message.",
  },
  {
    metric: "M3 Direct Chat",
    title: "Quote Cards to bookings.",
    detail:
      "Negotiate timing with live read receipts and turn custom offer cards into confirmed recurring sessions.",
  },
];

interface HeroEditorialProps {
  neighborhood: string;
  radiusKm: number;
  query: string;
  onQueryChange: (val: string) => void;
  onRadiusChange: (km: number) => void;
  onSearchSubmit: () => void;
  onOpenLocation: () => void;
  totalCount: number;
  latencyMs: number | null;
  newSellerSharePercent: number;
}

export function HeroEditorial({
  neighborhood,
  radiusKm,
  query,
  onQueryChange,
  onRadiusChange,
  onSearchSubmit,
  onOpenLocation,
  totalCount,
  latencyMs,
  newSellerSharePercent,
}: HeroEditorialProps) {
  const { theme } = useApp();
  const scopeRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [videoReady, setVideoReady] = useState(false);

  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      if (vid.readyState >= 2) {
        setVideoReady(true);
      }
      vid.play().catch(() => {
        // Autoplay may be blocked in strict environments; canvas ambient layer stays active
      });
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    let t = 0;
    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      const rows = 14;
      const cols = 48;
      for (let r = 0; r < rows; r++) {
        const yBase = height * (0.28 + (r / rows) * 0.56);
        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const x = (c / cols) * width;
          const wave =
            Math.sin(c * 0.22 + t + r * 0.45) * 18 +
            Math.cos(c * 0.11 - t * 0.7 + r * 0.3) * 10;
          const y = yBase + wave;
          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const alpha =
          themeRef.current === "light"
            ? 0.085 + (r / rows) * 0.145
            : 0.045 + (r / rows) * 0.095;
        ctx.strokeStyle =
          themeRef.current === "light"
            ? `rgba(20, 20, 20, ${alpha.toFixed(3)})`
            : `rgba(229, 211, 179, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    if (reduceMotion) {
      drawFrame();
    } else {
      const tick = () => {
        t += 0.012;
        drawFrame();
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener("resize", resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [theme]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          reduceMotion: "(prefers-reduced-motion: reduce)",
          fullMotion: "(prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const reduceMotion = context.conditions?.reduceMotion;

          if (reduceMotion) {
            gsap.set(
              [
                ".hero-line-inner",
                ".hero-fade",
                ".manifesto-word",
                ".pillar-card",
              ],
              { clearProps: "all", opacity: 1, y: 0, yPercent: 0 }
            );
            return;
          }

          // Hero entrance choreography
          const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
          tl.from(".hero-line-inner", {
            yPercent: 110,
            duration: 0.9,
            stagger: 0.12,
            clearProps: "transform",
          }).from(
            ".hero-fade",
            {
              y: 18,
              autoAlpha: 0,
              duration: 0.75,
              stagger: 0.09,
              clearProps: "transform,opacity,visibility",
            },
            "-=0.45"
          );

          // Manifesto scrubbed word fill
          gsap.fromTo(
            ".manifesto-word",
            { opacity: 0.24 },
            {
              opacity: 1,
              stagger: 0.04,
              ease: "none",
              scrollTrigger: {
                trigger: ".manifesto-section",
                start: "top 78%",
                end: "bottom 58%",
                scrub: 0.6,
              },
            }
          );

          // Capability cards scroll entrance
          gsap.from(".pillar-card", {
            y: 26,
            autoAlpha: 0,
            duration: 0.75,
            stagger: 0.1,
            ease: "power3.out",
            clearProps: "transform,opacity,visibility",
            scrollTrigger: {
              trigger: ".pillars-grid",
              start: "top 82%",
              once: true,
            },
          });
        }
      );
    },
    { scope: scopeRef }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <div ref={scopeRef}>
      {/* 100dvh Full-Viewport Hero */}
      <section className="relative -mt-16 flex min-h-[100dvh] flex-col justify-end overflow-hidden bg-[#09090B] px-5 pt-28 pb-10 sm:px-8 sm:pb-14">
        {/* Procedural Monochrome Contour Layer */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-700 ${
            theme === "light" || !videoReady ? "opacity-100" : "opacity-0"
          }`}
        />

        {/* Ambient MotionSites Background Video */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
            videoReady
              ? theme === "light"
                ? "opacity-30 grayscale contrast-125 brightness-110"
                : "opacity-90"
              : "opacity-0"
          }`}
        >
          <video
            ref={videoRef}
            src={HERO_VIDEO_URL}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            onLoadedData={() => setVideoReady(true)}
            onCanPlay={() => setVideoReady(true)}
            onPlaying={() => setVideoReady(true)}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Smooth Gradient Scrim adapting to Obsidian Dark / Editorial Paper Light */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-colors duration-300 ${
            theme === "light"
              ? "bg-gradient-to-t from-[#EAE6DF] via-[#EAE6DF]/52 to-[#EAE6DF]/70"
              : "bg-gradient-to-t from-[#09090B] via-[#09090B]/25 to-[#09090B]/55"
          }`}
        />

        {/* Editorial Guide Lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-full max-w-7xl -translate-x-1/2 border-x border-[#242429]/50 lg:block"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center">
          <h1
            style={{
              fontSize: "clamp(2.85rem, 6vw, 5.4rem)",
              lineHeight: 0.98,
              letterSpacing: "-0.035em",
            }}
            className="font-medium text-[#FAFAFA]"
          >
            <span className="block overflow-hidden py-1">
              <span className="hero-line-inner block">Local craft, within</span>
            </span>
            <span className="block overflow-hidden py-1">
              <span className="hero-line-inner block">
                <span className="font-serif-editorial pr-1.5 font-normal italic text-[#E5D3B3]">
                  walking
                </span>{" "}
                distance.
              </span>
            </span>
          </h1>

          <p className="hero-fade mt-5 max-w-xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
            Book neighborhood piano coaches, doorstep bike mechanics, home bakers, and
            tutors around {neighborhood} with transparent local rates.
          </p>

          {/* Single Floating Search Console */}
          <form
            onSubmit={handleSubmit}
            className="hero-fade mt-8 flex w-full max-w-2xl flex-col gap-2 rounded-xl border border-[#242429] bg-[#111114]/90 p-2 shadow-2xl backdrop-blur-xl sm:flex-row sm:items-center"
          >
            <div className="relative flex flex-1 items-center rounded-lg bg-[#09090B]/80 border border-transparent focus-within:border-[#E5D3B3]/40 transition-colors">
              <label htmlFor="hero-capsule-query" className="sr-only">
                Search neighborhood skills
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#71717A]"
                aria-hidden="true"
              />
              <input
                id="hero-capsule-query"
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Piano teacher, bike repair, sourdough..."
                className="h-11 w-full bg-transparent pr-3 pl-10 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-[#242429] pt-2 sm:border-t-0 sm:pt-0">
              <label htmlFor="hero-capsule-radius" className="sr-only">
                Search radius
              </label>
              <AppSelect
                id="hero-capsule-radius"
                ariaLabel="Search radius"
                value={radiusKm}
                onChange={(val) => onRadiusChange(Number(val))}
                options={[
                  { value: "1", label: "1 km" },
                  { value: "2", label: "2 km" },
                  { value: "5", label: "5 km" },
                  { value: "10", label: "10 km" },
                  { value: "25", label: "25 km" },
                ]}
                className="font-mono-num h-11 min-w-[92px] text-xs font-medium text-[#E5D3B3]"
                menuClassName="min-w-[120px]"
                align="right"
              />

              <button
                type="submit"
                className="btn-tactile h-11 shrink-0 rounded-lg bg-[#E5D3B3] px-5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
              >
                Search
              </button>
            </div>
          </form>

          {/* Minimal Inline Live Metric Strip */}
          <div className="hero-fade mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#A1A1AA]">
            <button
              type="button"
              onClick={onOpenLocation}
              className="inline-flex items-center gap-1.5 text-[#FAFAFA] hover:text-[#E5D3B3] transition-colors"
            >
              <MapPin className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
              <span>{neighborhood}</span>
            </button>
            <span className="text-[#71717A]" aria-hidden="true">
              •
            </span>
            <span className="font-mono-num text-[#FAFAFA]">
              {totalCount} locals nearby
            </span>
            {latencyMs !== null && (
              <>
                <span className="text-[#71717A]" aria-hidden="true">
                  •
                </span>
                <span className="font-mono-num text-[#E5D3B3]">{latencyMs} ms</span>
              </>
            )}
            <span className="text-[#71717A]" aria-hidden="true">
              •
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#E5D3B3]"
                aria-hidden="true"
              />
              <span>New Talent Boost ({newSellerSharePercent}%)</span>
            </span>
          </div>

          <a
            href="#directory"
            aria-label="Scroll to local marketplace directory"
            className="hero-fade mt-8 inline-flex items-center gap-1.5 text-[11px] font-mono-num tracking-wider text-[#71717A] uppercase hover:text-[#E5D3B3] transition-colors"
          >
            <span>Browse directory</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Editorial Scroll Manifesto */}
      <section className="manifesto-section border-t border-[#242429] bg-[#09090B] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-4xl">
          <p
            style={{ fontSize: "clamp(1.65rem, 3.3vw, 2.75rem)", lineHeight: 1.24 }}
            className="font-medium tracking-[-0.025em] text-[#FAFAFA]"
          >
            {MANIFESTO_WORDS.map((word, idx) => (
              <span key={idx} className="manifesto-word inline-block">
                {word}&nbsp;
              </span>
            ))}
          </p>
        </div>
      </section>

      {/* 4 Architectural QFD Pillars */}
      <section className="border-t border-[#242429] bg-[#09090B] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="font-serif-editorial text-3xl tracking-tight text-[#FAFAFA] sm:text-4xl">
              Four mechanics that keep local work fair.
            </h2>
            <span className="font-mono-num text-xs text-[#E5D3B3]">
              Active radius: {formatDistanceLabel(radiusKm).replace(" away", "")}
            </span>
          </div>

          <div className="pillars-grid mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((item) => (
              <div
                key={item.metric}
                className="pillar-card rounded-xl border border-[#242429] bg-[#111114] p-6 transition-[transform,border-color,background-color,box-shadow] duration-250 hover:-translate-y-1.5 hover:border-[#E5D3B3]/45 hover:bg-[#18181C]/80 hover:shadow-[0_18px_38px_-16px_rgba(229,211,179,0.16)]"
              >
                <span className="font-mono-num inline-flex rounded border border-[#242429] bg-[#18181C] px-2.5 py-0.5 text-[11px] text-[#E5D3B3]">
                  {item.metric}
                </span>
                <h3 className="mt-5 text-base font-semibold tracking-tight text-[#FAFAFA]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
