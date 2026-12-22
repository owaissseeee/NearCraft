import type { Metadata } from "next";
import {
  Instrument_Serif,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { LocationModal } from "@/components/LocationModal";
import { AuthModal } from "@/components/AuthModal";
import { PageTransition } from "@/components/PageTransition";

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NearCraft — Hyper-Local Hobbyist & Freelancer Marketplace",
  description:
    "Discover skilled neighbors within walking distance—piano coaches, bike mechanics, home bakers, and tutors with transparent local rates.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${instrumentSerif.variable} ${plusJakarta.variable} ${jetbrains.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('nearcraft_theme');var m=t==='dark'?'dark':'light';document.documentElement.setAttribute('data-theme',m);document.documentElement.style.colorScheme=m;}catch(e){}`,
          }}
        />
      </head>
      <body className="flex min-h-dvh flex-col bg-[#09090B] text-[#FAFAFA] antialiased">
        <AppProvider>
          <Navbar />
          <LocationModal />
          <AuthModal />
          <main id="main-content" className="flex-1 pt-16">
            <PageTransition>{children}</PageTransition>
          </main>
          <footer className="mt-20 border-t border-[#242429] bg-[#09090B] py-8">
            <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-5 text-xs text-[#71717A] sm:flex-row sm:items-center sm:px-8">
              <div className="flex items-center gap-3">
                <span className="font-serif-editorial text-lg tracking-tight text-[#FAFAFA]">
                  NearCraft
                </span>
                <span>Hyper-local neighborhood craft &amp; direct booking.</span>
              </div>
              <div className="flex flex-wrap items-center gap-5 text-[#A1A1AA]">
                <a href="/pricing-guide" className="hover:text-[#E5D3B3] transition-colors">
                  Price Estimator
                </a>
                <a href="/requests" className="hover:text-[#E5D3B3] transition-colors">
                  Local Requests
                </a>
                <a href="/onboarding" className="hover:text-[#E5D3B3] transition-colors">
                  List a Skill
                </a>
                <a href="/dashboard" className="hover:text-[#E5D3B3] transition-colors">
                  Dashboard
                </a>
              </div>
            </div>
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
