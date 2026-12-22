"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  LogOut,
  User,
  LayoutDashboard,
  Sparkles,
  Menu,
  X,
  MapPin,
  Sun,
  Moon,
} from "lucide-react";
import { useApp } from "./AppProvider";

export function Navbar() {
  const pathname = usePathname();
  const {
    user,
    unreadCount,
    pendingReviewCount,
    location,
    setLocationModalOpen,
    setAuthModalOpen,
    switchDemoRole,
    logout,
    theme,
    toggleTheme,
  } = useApp();

  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const demoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (demoRef.current && !demoRef.current.contains(e.target as Node)) {
        setDemoMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDemoMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const navLinks = [
    { href: "/", label: "Explore" },
    { href: "/pricing-guide", label: "Estimator" },
    { href: "/requests", label: "Local Requests" },
    {
      href: "/messages",
      label: "Messages",
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    {
      href: "/bookings",
      label: "Bookings",
      badge: pendingReviewCount > 0 ? pendingReviewCount : undefined,
    },
  ];

  const isFreelancer = Boolean(user?.freelancerProfile);

  const demoLabel =
    user?.email === "client@demo.com"
      ? "Client Demo"
      : user?.email === "freelancer@demo.com"
        ? "Freelancer Demo"
        : user?.email === "newhobbyist@demo.com"
          ? "Hobbyist Demo"
          : user
            ? user.name.split(" ")[0]
            : "Demo Role";

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-[#242429] bg-[#09090B]/90 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#E5D3B3] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#09090B]"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        {/* Left: Minimal NearCraft Logo + Compact Location Trigger */}
        <div className="flex items-center gap-4 whitespace-nowrap">
          <Link
            href="/"
            className="group flex items-center gap-3 text-[#FAFAFA]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded border border-[#E5D3B3]/40 text-[#E5D3B3] transition-transform duration-500 group-hover:rotate-45">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 17L9.5 7L15 14L20 6"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
                <circle cx="4" cy="17" r="1.5" fill="currentColor" />
                <circle cx="9.5" cy="7" r="1.5" fill="currentColor" />
                <circle cx="15" cy="14" r="1.5" fill="currentColor" />
                <circle cx="20" cy="6" r="1.5" fill="currentColor" />
              </svg>
            </span>
            <span className="font-serif-editorial text-2xl tracking-tight text-[#FAFAFA]">
              NearCraft
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            aria-label={`Location: ${location.neighborhood}, ${location.radiusKm} kilometers`}
            className="btn-tactile hidden h-8 items-center gap-2 rounded-lg border border-[#242429] bg-[#111114] px-3 text-xs font-medium text-[#FAFAFA] hover:border-[#E5D3B3]/40 sm:inline-flex"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#E5D3B3]" aria-hidden="true" />
            <span className="text-[#A1A1AA]">{location.neighborhood}</span>
            <span className="text-[#71717A]" aria-hidden="true">
              /
            </span>
            <span className="font-mono-num text-[#E5D3B3]">{location.radiusKm} km</span>
            <MapPin className="h-3 w-3 text-[#71717A]" aria-hidden="true" />
          </button>
        </div>

        {/* Center: Crisp single-row links with champagne underline animation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 whitespace-nowrap lg:flex"
        >
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative inline-flex items-center gap-2 py-1.5 text-xs font-medium tracking-wide whitespace-nowrap transition-colors ${
                  active
                    ? "text-[#FAFAFA]"
                    : "nav-item text-[#A1A1AA] hover:text-[#FAFAFA]"
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="font-mono-num inline-flex h-4 min-w-4 items-center justify-center rounded bg-[#E5D3B3] px-1.5 text-[10px] font-semibold text-[#09090B]">
                    {item.badge}
                  </span>
                )}
                {active && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute right-0 -bottom-0.5 left-0 h-[1.5px] bg-[#E5D3B3]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Theme Toggle + Demo Role + Sign In + List a Skill CTA */}
        <div className="hidden items-center gap-2.5 whitespace-nowrap lg:flex">
          <button
            type="button"
            onClick={(e) => toggleTheme(e)}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#111114] text-[#E5D3B3] hover:border-[#E5D3B3]/40"
          >
            <AnimatePresence mode="wait" initial={false}>
              {theme === "dark" ? (
                <motion.span
                  key="sun"
                  initial={{ opacity: 0, rotate: -65, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 65, scale: 0.7 }}
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                  className="flex items-center justify-center"
                >
                  <Sun className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ opacity: 0, rotate: 65, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -65, scale: 0.7 }}
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                  className="flex items-center justify-center"
                >
                  <Moon className="h-4 w-4" aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <div className="relative" ref={demoRef}>
            <button
              type="button"
              onClick={() => setDemoMenuOpen((o) => !o)}
              aria-expanded={demoMenuOpen}
              aria-haspopup="menu"
              className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111114] px-3 text-xs font-mono-num whitespace-nowrap text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  user ? "bg-[#E5D3B3]" : "bg-[#71717A]"
                }`}
                aria-hidden="true"
              />
              <span>{demoLabel}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#71717A] transition-transform duration-200 ${
                  demoMenuOpen ? "rotate-180 text-[#E5D3B3]" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {demoMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                  role="menu"
                  className="absolute right-0 mt-2 max-h-72 w-60 origin-top-right overflow-y-auto rounded-xl border border-[#242429] bg-[#111114] p-1.5 shadow-2xl"
                >
                  <p className="px-3 py-1.5 text-[11px] font-mono-num uppercase tracking-wider text-[#71717A]">
                    Switch Seeded Demo Role
                  </p>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDemoMenuOpen(false);
                      void switchDemoRole("CLIENT");
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-[#FAFAFA] hover:bg-[#18181C]"
                  >
                    <span>Client Demo</span>
                    <span className="text-[11px] text-[#71717A]">Aarav</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDemoMenuOpen(false);
                      void switchDemoRole("FREELANCER");
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-[#FAFAFA] hover:bg-[#18181C]"
                  >
                    <span>Top Freelancer</span>
                    <span className="text-[11px] text-[#71717A]">Arjun</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDemoMenuOpen(false);
                      void switchDemoRole("NEW_HOBBYIST");
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium text-[#E5D3B3] hover:bg-[#18181C]"
                  >
                    <span>New Hobbyist</span>
                    <span className="text-[11px] text-[#A1A1AA]">M6 Boost</span>
                  </button>

                  {user && (
                    <>
                      <div className="my-1.5 border-t border-[#242429]" />
                      <Link
                        href="/dashboard"
                        role="menuitem"
                        onClick={() => setDemoMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#A1A1AA] hover:bg-[#18181C] hover:text-[#FAFAFA]"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                        My Dashboard
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setDemoMenuOpen(false);
                          void logout();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-400 hover:bg-[#18181C]"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        Sign Out ({user.name.split(" ")[0]})
                      </button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {user ? (
            <button
              type="button"
              onClick={() => void logout()}
              className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111114] px-3 text-xs font-medium whitespace-nowrap text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111114] px-3.5 text-xs font-medium whitespace-nowrap text-[#FAFAFA] hover:border-[#E5D3B3]/40"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </button>
          )}

          <Link
            href={isFreelancer ? "/dashboard" : "/onboarding"}
            className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#E5D3B3] px-4 text-xs font-semibold whitespace-nowrap text-[#09090B] hover:bg-[#FAFAFA]"
          >
            {isFreelancer ? (
              <>
                <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
                Dashboard
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                List a Skill
              </>
            )}
          </Link>
        </div>

        {/* Mobile Burger */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={(e) => toggleTheme(e)}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#111114] text-[#E5D3B3]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            aria-label="Set location and radius"
            className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#242429] bg-[#111114] px-2.5 text-[11px] font-medium text-[#FAFAFA] sm:hidden"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#E5D3B3]" aria-hidden="true" />
            <span className="font-mono-num text-[#E5D3B3]">{location.radiusKm}km</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="btn-tactile flex h-10 w-10 items-center justify-center rounded-lg border border-[#242429] bg-[#111114] text-[#FAFAFA] hover:border-[#E5D3B3]/40"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="border-b border-[#242429] bg-[#09090B]/95 px-5 py-5 backdrop-blur-xl lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="space-y-1">
              {[
                ...navLinks,
                { href: "/dashboard", label: "Dashboard" },
              ].map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-11 items-center justify-between rounded-lg px-3.5 text-sm font-medium ${
                      active
                        ? "bg-[#18181C] border border-[#242429] text-[#E5D3B3]"
                        : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {"badge" in item && item.badge !== undefined && (
                      <span className="font-mono-num rounded bg-[#E5D3B3] px-2 py-0.5 text-xs font-semibold text-[#09090B]">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 space-y-2.5 border-t border-[#242429] pt-4">
              <Link
                href="/onboarding"
                onClick={() => setMobileMenuOpen(false)}
                className="btn-tactile flex h-11 w-full items-center justify-center rounded-lg bg-[#E5D3B3] text-sm font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
              >
                List a Skill
              </Link>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void switchDemoRole("CLIENT");
                  }}
                  className="min-h-10 rounded-lg border border-[#242429] bg-[#111114] px-2 text-xs font-medium text-[#FAFAFA]"
                >
                  Client
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void switchDemoRole("FREELANCER");
                  }}
                  className="min-h-10 rounded-lg border border-[#242429] bg-[#111114] px-2 text-xs font-medium text-[#FAFAFA]"
                >
                  Freelancer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void switchDemoRole("NEW_HOBBYIST");
                  }}
                  className="min-h-10 rounded-lg border border-[#E5D3B3]/35 bg-[#111114] px-2 text-xs font-medium text-[#E5D3B3]"
                >
                  Hobbyist
                </button>
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void logout();
                  }}
                  className="flex min-h-10 w-full items-center justify-center rounded-lg border border-[#242429] text-xs font-medium text-red-400"
                >
                  Sign Out ({user.name})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="flex min-h-10 w-full items-center justify-center rounded-lg border border-[#242429] text-xs font-medium text-[#FAFAFA]"
                >
                  Sign In / Sign Up
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
