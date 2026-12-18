"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Navigation, Sparkles, UserCheck, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { AppSelect } from "./AppSelect";
import { NEIGHBORHOOD_PRESETS } from "@/lib/neighborhoods";

export function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    refreshAuth,
    switchDemoRole,
    detectCurrentLocation,
    detectingLocation,
    showToast,
  } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [neighborhood, setNeighborhood] = useState("Jamia Nagar");
  const [customNeighborhood, setCustomNeighborhood] = useState("");
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(
    null
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authModalOpen) return;
    setError("");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAuthModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authModalOpen, setAuthModalOpen]);

  const handleDetectForSignup = async () => {
    const detected = await detectCurrentLocation(false);
    if (!detected) return;

    setCoords({ latitude: detected.latitude, longitude: detected.longitude });
    const exactMatch = NEIGHBORHOOD_PRESETS.find(
      (n) => n.name.toLowerCase() === detected.neighborhood.toLowerCase()
    );
    if (exactMatch) {
      setNeighborhood(exactMatch.name);
      setCustomNeighborhood("");
    } else {
      setNeighborhood("__OTHER__");
      setCustomNeighborhood(detected.neighborhood);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const finalNeighborhood =
        neighborhood === "__OTHER__"
          ? customNeighborhood.trim() || "Jamia Nagar"
          : neighborhood;
      const preset = NEIGHBORHOOD_PRESETS.find((n) => n.name === finalNeighborhood);
      const payload =
        mode === "login"
          ? { email, password }
          : {
              name,
              email,
              password,
              neighborhood: finalNeighborhood,
              latitude: coords?.latitude ?? preset?.latitude,
              longitude: coords?.longitude ?? preset?.longitude,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
        setSubmitting(false);
        return;
      }

      await refreshAuth();
      setAuthModalOpen(false);
      showToast(
        mode === "login"
          ? `Welcome back, ${data.user.name}`
          : `Account created for ${data.user.name}`,
        "success"
      );
    } catch {
      setError("Network error while authenticating.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (role: "CLIENT" | "FREELANCER" | "NEW_HOBBYIST") => {
    setSubmitting(true);
    await switchDemoRole(role);
    setSubmitting(false);
    setAuthModalOpen(false);
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          onClick={() => setAuthModalOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] } }}
            exit={{ opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.14, ease: [0.23, 1, 0.32, 1] } }}
            className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl border border-[#242429] bg-[#111114] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="auth-modal-title"
                  className="font-serif-editorial text-2xl tracking-tight text-[#FAFAFA]"
                >
                  {mode === "login" ? "Sign in to NearCraft" : "Join your neighborhood"}
                </h2>
                <p className="mt-1 text-sm text-[#A1A1AA]">
                  Pick a pre-seeded demo account or sign in with email.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close sign in dialog"
                className="btn-tactile flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#18181C] text-[#A1A1AA] hover:border-[#E5D3B3]/40 hover:text-[#FAFAFA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-[#242429] bg-[#18181C] p-3">
              <p className="font-mono-num text-[11px] uppercase tracking-wider text-[#71717A]">1-Click Demo Roles</p>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo("CLIENT")}
                  className="btn-tactile flex items-center justify-center gap-1.5 rounded-lg border border-[#242429] bg-[#111114] px-2.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#E5D3B3]/40"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                  Client
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo("FREELANCER")}
                  className="btn-tactile flex items-center justify-center gap-1.5 rounded-lg border border-[#242429] bg-[#111114] px-2.5 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#E5D3B3]/40"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[#E5D3B3]" aria-hidden="true" />
                  Freelancer
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDemo("NEW_HOBBYIST")}
                  className="btn-tactile flex items-center justify-center gap-1.5 rounded-lg border border-[#E5D3B3]/35 bg-[#111114] px-2.5 py-2 text-xs font-medium text-[#E5D3B3] hover:border-[#E5D3B3]/60"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Hobbyist
                </button>
              </div>
            </div>

            <div className="mt-4 flex rounded-lg border border-[#242429] bg-[#18181C] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`flex-1 rounded py-1.5 text-xs font-semibold transition-colors ${
                  mode === "login"
                    ? "bg-[#E5D3B3] text-[#09090B]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className={`flex-1 rounded py-1.5 text-xs font-semibold transition-colors ${
                  mode === "register"
                    ? "bg-[#E5D3B3] text-[#09090B]"
                    : "text-[#A1A1AA] hover:text-[#FAFAFA]"
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-[#A1A1AA]"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="mt-1 h-11 w-full rounded-lg border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#E5D3B3] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@demo.com"
                  className="mt-1 h-11 w-full rounded-lg border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#E5D3B3] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[#A1A1AA]"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="mt-1 h-11 w-full rounded-lg border border-[#242429] bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#E5D3B3] focus:outline-none"
                />
              </div>

              {mode === "register" && (
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="auth-neighborhood"
                        className="block text-xs font-medium text-[#A1A1AA]"
                      >
                        Home Neighborhood
                      </label>
                      <button
                        type="button"
                        disabled={detectingLocation}
                        onClick={() => void handleDetectForSignup()}
                        className="btn-tactile inline-flex items-center gap-1 rounded border border-[#E5D3B3]/35 bg-[#18181C] px-2 py-1 text-[11px] font-medium text-[#E5D3B3] hover:border-[#E5D3B3]/65 disabled:opacity-60"
                      >
                        <Navigation className="h-3 w-3" aria-hidden="true" />
                        {detectingLocation ? "Detecting..." : "Detect My Location"}
                      </button>
                    </div>
                    <div className="mt-1">
                      <AppSelect
                        id="auth-neighborhood"
                        ariaLabel="Home Neighborhood"
                        value={neighborhood}
                        onChange={(val) => {
                          setNeighborhood(val);
                          const preset = NEIGHBORHOOD_PRESETS.find(
                            (n) => n.name === val
                          );
                          if (preset) {
                            setCoords({
                              latitude: preset.latitude,
                              longitude: preset.longitude,
                            });
                            setCustomNeighborhood("");
                          }
                        }}
                        options={[
                          ...NEIGHBORHOOD_PRESETS.map((n) => ({
                            value: n.name,
                            label: n.name,
                          })),
                          { value: "__OTHER__", label: "Other / Custom Area" },
                        ]}
                        className="h-11"
                      />
                    </div>
                  </div>

                  {neighborhood === "__OTHER__" && (
                    <div>
                      <label
                        htmlFor="auth-custom-hood"
                        className="block text-xs font-medium text-[#E5D3B3]"
                      >
                        Detected / Custom Locality
                      </label>
                      <input
                        id="auth-custom-hood"
                        type="text"
                        required
                        value={customNeighborhood}
                        onChange={(e) => setCustomNeighborhood(e.target.value)}
                        placeholder="e.g. Jamia Millia Gate 7, Shaheen Bagh..."
                        className="mt-1 h-11 w-full rounded-lg border border-[#E5D3B3]/35 bg-[#18181C] px-3 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#E5D3B3] focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-950/40 px-3 py-2 text-xs font-medium text-red-200"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-tactile h-11 w-full rounded-lg bg-[#E5D3B3] text-sm font-semibold text-[#09090B] hover:bg-[#FAFAFA] disabled:opacity-60"
              >
                {submitting
                  ? "Please wait..."
                  : mode === "login"
                    ? "Sign In"
                    : "Create Account"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
