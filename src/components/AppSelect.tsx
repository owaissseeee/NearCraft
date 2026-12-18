"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface AppSelectProps {
  id?: string;
  value: string | number;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  menuClassName?: string;
  align?: "left" | "right";
}

export function AppSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "Select option",
  ariaLabel,
  className = "",
  menuClassName = "",
  align = "left",
}: AppSelectProps) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const strValue = String(value);
  const selectedOption = options.find((opt) => opt.value === strValue);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      '[data-selected="true"]'
    );
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [open]);

  const toggleOpen = () => {
    if (!open && rootRef.current) {
      const rect = rootRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUp(spaceBelow < 240 && rect.top > spaceBelow);
    }
    setOpen((prev) => !prev);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleOpen}
        className={`btn-tactile flex w-full items-center justify-between gap-2 rounded-lg border px-3 text-left text-sm transition-colors focus:outline-none ${
          open
            ? "border-[#E5D3B3]/70 bg-[#18181C] text-[#FAFAFA] ring-1 ring-[#E5D3B3]/25"
            : "border-[#242429] bg-[#18181C] text-[#FAFAFA] hover:border-[#E5D3B3]/45"
        } ${className}`}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-[#E5D3B3]" : "text-[#71717A]"
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{
              opacity: 0,
              y: openUp ? 6 : -6,
              scale: 0.97,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: openUp ? 4 : -4,
              scale: 0.97,
            }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            role="listbox"
            aria-label={ariaLabel || placeholder}
            className={`absolute z-50 min-w-full rounded-xl border border-[#242429] bg-[#111114]/98 p-1.5 shadow-[0_22px_50px_rgba(0,0,0,0.88)] backdrop-blur-xl ${
              openUp ? "bottom-full mb-1.5 origin-bottom" : "top-full mt-1.5 origin-top"
            } ${align === "right" ? "right-0" : "left-0"} ${menuClassName}`}
          >
            <div
              ref={listRef}
              className="max-h-56 space-y-0.5 overflow-y-auto overscroll-contain pr-0.5"
            >
              {options.map((opt) => {
                const isSelected = opt.value === strValue;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      isSelected
                        ? "bg-[#E5D3B3] font-semibold text-[#09090B]"
                        : "font-medium text-[#D4D4D8] hover:bg-[#18181C] hover:text-[#FAFAFA]"
                    }`}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {opt.hint && (
                        <span
                          className={`font-mono-num text-[10px] ${
                            isSelected ? "text-[#09090B]/75" : "text-[#71717A]"
                          }`}
                        >
                          {opt.hint}
                        </span>
                      )}
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
