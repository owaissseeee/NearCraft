"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { DEFAULT_LOCATION } from "@/lib/neighborhoods";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export type ThemeMode = "dark" | "light";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: "CLIENT" | "FREELANCER" | "BOTH";
  avatarUrl?: string | null;
  neighborhood: string;
  latitude: number;
  longitude: number;
  freelancerProfile?: {
    id: string;
    headline: string;
    isNewSeller: boolean;
    completedGigs: number;
    avgRating: number;
    reviewCount: number;
    serviceRadiusKm: number;
    meetsInPerson: boolean;
    offersRemote: boolean;
  } | null;
}

export interface LocationState {
  neighborhood: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
}

interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error";
}

interface AppContextValue {
  user: SessionUser | null;
  authLoading: boolean;
  unreadCount: number;
  pendingReviewCount: number;
  location: LocationState;
  setLocation: (next: LocationState) => void;
  detectCurrentLocation: (silent?: boolean) => Promise<LocationState | null>;
  detectingLocation: boolean;
  refreshAuth: () => Promise<void>;
  switchDemoRole: (role: "CLIENT" | "FREELANCER" | "NEW_HOBBYIST") => Promise<void>;
  logout: () => Promise<void>;
  locationModalOpen: boolean;
  setLocationModalOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  theme: ThemeMode;
  toggleTheme: (event?: React.MouseEvent<HTMLElement>) => void;
  showToast: (message: string, tone?: "success" | "error") => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const STORAGE_KEY = "nearcraft_location_v2";
const THEME_STORAGE_KEY = "nearcraft_theme";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingReviewCount, setPendingReviewCount] = useState(0);
  const [location, setLocationState] = useState<LocationState>({
    neighborhood: DEFAULT_LOCATION.name,
    latitude: DEFAULT_LOCATION.latitude,
    longitude: DEFAULT_LOCATION.longitude,
    radiusKm: 5,
  });
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      const initial: ThemeMode = savedTheme === "dark" ? "dark" : "light";
      setTheme(initial);
      document.documentElement.setAttribute("data-theme", initial);
      document.documentElement.style.colorScheme = initial;
    } catch {
      document.documentElement.setAttribute("data-theme", "light");
      document.documentElement.style.colorScheme = "light";
    }
  }, []);

  const toggleTheme = useCallback(
    (event?: React.MouseEvent<HTMLElement>) => {
      const next: ThemeMode = theme === "dark" ? "light" : "dark";

      const commitTheme = () => {
        setTheme(next);
        document.documentElement.setAttribute("data-theme", next);
        document.documentElement.style.colorScheme = next;
        try {
          localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
          // ignore storage failure
        }
      };

      const reduceMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const docWithTransition = document as Document & {
        startViewTransition?: (cb: () => void) => {
          ready: Promise<void>;
          finished: Promise<void>;
        };
      };

      if (!reduceMotion && typeof docWithTransition.startViewTransition === "function") {
        const rect = event?.currentTarget?.getBoundingClientRect();
        const x =
          event && event.clientX > 0
            ? event.clientX
            : rect
              ? rect.left + rect.width / 2
              : window.innerWidth - 96;
        const y =
          event && event.clientY > 0
            ? event.clientY
            : rect
              ? rect.top + rect.height / 2
              : 32;

        const maxRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );

        const transition = docWithTransition.startViewTransition(() => {
          flushSync(() => {
            commitTheme();
          });
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${maxRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 540,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: "::view-transition-new(root)",
              }
            );
          })
          .catch(() => {
            // fallback already applied synchronously
          });
        return;
      }

      if (!reduceMotion) {
        document.documentElement.classList.add("theme-transition");
        window.setTimeout(() => {
          document.documentElement.classList.remove("theme-transition");
        }, 420);
      }
      commitTheme();
    },
    [theme]
  );

  const showToast = useCallback((message: string, tone: "success" | "error" = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const setLocation = useCallback((next: LocationState) => {
    setLocationState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage error
    }
  }, []);

  const detectCurrentLocation = useCallback(
    async (silent = false): Promise<LocationState | null> => {
      setDetectingLocation(true);

      const getBrowserPosition = (): Promise<GeolocationPosition | null> => {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
          return Promise.resolve(null);
        }
        return new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve(pos),
            () => resolve(null),
            {
              enableHighAccuracy: true,
              timeout: 7000,
              maximumAge: 120000,
            }
          );
        });
      };

      try {
        const pos = await getBrowserPosition();

        if (pos) {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const revRes = await fetch(
            `/api/geo/reverse?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`,
            { cache: "no-store" }
          );
          const revData = revRes.ok ? await revRes.json() : null;
          const resolved: LocationState = {
            neighborhood: revData?.neighborhood || "Current Location",
            latitude: lat,
            longitude: lng,
            radiusKm: location.radiusKm,
          };
          setLocation(resolved);
          if (!silent) {
            showToast(`Location set to ${resolved.neighborhood}`, "success");
          }
          return resolved;
        }

        // Fallback to IP-based geolocation when browser GPS is blocked/unavailable
        const ipRes = await fetch("/api/geo/detect", { cache: "no-store" });
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          const resolved: LocationState = {
            neighborhood: ipData.neighborhood || DEFAULT_LOCATION.name,
            latitude: ipData.latitude ?? DEFAULT_LOCATION.latitude,
            longitude: ipData.longitude ?? DEFAULT_LOCATION.longitude,
            radiusKm: location.radiusKm,
          };
          setLocation(resolved);
          if (!silent) {
            showToast(
              ipData.source === "ip"
                ? `Detected approximate location: ${resolved.neighborhood}`
                : `GPS unavailable; using ${resolved.neighborhood}`,
              "success"
            );
          }
          return resolved;
        }

        if (!silent) {
          showToast("Could not detect location automatically; choose an area below.", "error");
        }
        return null;
      } catch {
        if (!silent) {
          showToast("Location detection failed; pick an area from the search box.", "error");
        }
        return null;
      } finally {
        setDetectingLocation(false);
      }
    },
    [location.radiusKm, setLocation, showToast]
  );

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user ?? null);
      setUnreadCount(data.unreadCount ?? 0);
      setPendingReviewCount(data.pendingReviewCount ?? 0);
    } catch {
      // ignore network failure during refresh
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let hasSaved = false;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<LocationState>;
        if (
          typeof parsed.neighborhood === "string" &&
          typeof parsed.latitude === "number" &&
          typeof parsed.longitude === "number" &&
          typeof parsed.radiusKm === "number"
        ) {
          hasSaved = true;
          setLocationState({
            neighborhood: parsed.neighborhood,
            latitude: parsed.latitude,
            longitude: parsed.longitude,
            radiusKm: parsed.radiusKm,
          });
        }
      }
    } catch {
      // ignore invalid JSON
    }

    if (!hasSaved) {
      void detectCurrentLocation(true);
    }
    void refreshAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchDemoRole = useCallback(
    async (role: "CLIENT" | "FREELANCER" | "NEW_HOBBYIST") => {
      const res = await fetch("/api/auth/demo-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to switch demo role", "error");
        return;
      }
      await refreshAuth();
      const labels: Record<typeof role, string> = {
        CLIENT: "Client Demo active (Aarav Mehta)",
        FREELANCER: "Top Freelancer Demo active (Arjun Nair)",
        NEW_HOBBYIST: "New Hobbyist Demo active (Meera Rao)",
      };
      showToast(labels[role], "success");
    },
    [refreshAuth, showToast]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUnreadCount(0);
    setPendingReviewCount(0);
    showToast("Signed out", "success");
  }, [showToast]);

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider
        value={{
          user,
          authLoading,
          unreadCount,
          pendingReviewCount,
          location,
          setLocation,
          detectCurrentLocation,
          detectingLocation,
          refreshAuth,
          switchDemoRole,
          logout,
          locationModalOpen,
          setLocationModalOpen,
          authModalOpen,
          setAuthModalOpen,
          theme,
          toggleTheme,
          showToast,
        }}
      >
        {children}

        <div
          aria-live="polite"
          className="pointer-events-none fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2"
        >
          <AnimatePresence initial={false}>
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.97 }}
                transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                className={`pointer-events-auto flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md ${
                  toast.tone === "error"
                    ? "border-red-500/30 bg-[#1B1112]/95 text-red-200"
                    : "border-[#E5D3B3]/40 bg-[#18181C]/95 text-[#FAFAFA]"
                }`}
              >
                {toast.tone === "error" ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#E5D3B3]" aria-hidden="true" />
                )}
                <span className="flex-1">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                  aria-label="Dismiss notification"
                  className="rounded p-0.5 text-[#A1A1AA] hover:text-[#FAFAFA]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </AppContext.Provider>
    </MotionConfig>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
