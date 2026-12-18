"use client";

import React, { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Radio } from "lucide-react";

export interface RadarPin {
    id: string;
    name: string;
    title: string;
    distanceKm: number;
    isNewTalent: boolean;
}

export function RadarScope({
    radiusKm,
    pins,
    neighborhood,
    pulseKey,
    onSelectPin,
}: {
    radiusKm: number;
    pins: RadarPin[];
    neighborhood: string;
    pulseKey: number;
    onSelectPin?: (id: string) => void;
}) {
    const reduced = useReducedMotion();

    const plottedPins = useMemo(() => {
        return pins.slice(0, 12).map((pin, idx) => {
            // Deterministic angle spread using golden angle so pins don't overlap
            const angle = ((idx * 137.5 + pin.name.charCodeAt(0) * 19) * Math.PI) / 180;
            const ratio = Math.min(0.88, Math.max(0.16, pin.distanceKm / Math.max(1, radiusKm)));
            const x = 50 + Math.cos(angle) * (ratio * 44);
            const y = 50 + Math.sin(angle) * (ratio * 44);
            return { ...pin, x, y };
        });
    }, [pins, radiusKm]);

    return (
        <div className="glass-panel-emerald relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
                <div>
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#E5D3B3]">
                        <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                        Live Sonar Radar (M1)
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                        {neighborhood} • {radiusKm.toFixed(1)} km ring
                    </p>
                </div>
                <span className="font-mono-num rounded-full border border-[#E5D3B3]/30 bg-[#E5D3B3]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#E5D3B3]">
                    {pins.length} active pins
                </span>
            </div>

            {/* Radar Circle */}
            <div className="relative mx-auto my-3 aspect-square w-full max-w-[230px]">
                {/* Concentric rings */}
                {[24, 48, 72, 96].map((pct) => (
                    <div
                        key={pct}
                        style={{ width: `${pct}%`, height: `${pct}%` }}
                        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#E5D3B3]/20"
                    />
                ))}

                {/* Crosshair lines */}
                <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-[#E5D3B3]/15" />
                <div className="pointer-events-none absolute right-0 left-0 top-1/2 h-px -translate-y-1/2 bg-[#E5D3B3]/15" />

                {/* Radiating sonar pulse triggered on radius change */}
                {!reduced && (
                    <motion.div
                        key={pulseKey}
                        initial={{ scale: 0.25, opacity: 0.8 }}
                        animate={{ scale: 1.05, opacity: 0 }}
                        transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
                        className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#E5D3B3]/70"
                    />
                )}

                {/* Rotating sweep cone */}
                <div
                    className="radar-sweep pointer-events-none absolute inset-0 rounded-full"
                    style={{
                        background:
                            "conic-gradient(from 0deg, rgba(16,185,129,0.28) 0deg, rgba(16,185,129,0.03) 55deg, transparent 85deg)",
                    }}
                />

                {/* Center beacon */}
                <div className="absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E5D3B3] shadow-[0_0_16px_#E5D3B3]" />

                {/* Dynamic Freelancer Pins */}
                {plottedPins.map((pin) => (
                    <button
                        key={pin.id}
                        type="button"
                        onClick={() => onSelectPin?.(pin.id)}
                        title={`${pin.name} • ${pin.distanceKm.toFixed(1)} km away`}
                        aria-label={`${pin.name}, ${pin.distanceKm.toFixed(1)} km away`}
                        style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                        className="group absolute -translate-x-1/2 -translate-y-1/2 p-1"
                    >
                        <span
                            className={`block h-2.5 w-2.5 rounded-full transition-transform group-hover:scale-150 ${pin.isNewTalent
                                    ? "bg-[#FBBF24] shadow-[0_0_12px_#F59E0B]"
                                    : "bg-[#E5D3B3] shadow-[0_0_10px_#E5D3B3]"
                                }`}
                        />
                    </button>
                ))}
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#94A3B8]">
                <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#E5D3B3]" />
                    Established
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#FBBF24]" />
                    New Talent (M6)
                </span>
            </div>
        </div>
    );
}
