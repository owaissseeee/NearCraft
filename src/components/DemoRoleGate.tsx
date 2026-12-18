"use client";

import React from "react";
import { Sparkles, UserCheck, Lock } from "lucide-react";
import { useApp } from "./AppProvider";

export function DemoRoleGate({
  title = "Sign in to continue",
  description = "Choose a pre-seeded demo profile for instant testing or sign in with your own account.",
}: {
  title?: string;
  description?: string;
}) {
  const { switchDemoRole, setAuthModalOpen } = useApp();

  return (
            <div className="mx-auto my-16 max-w-xl rounded-xl border border-[#242429] bg-[#111114] p-8 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#242429] bg-[#18181C] text-[#E5D3B3]">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-serif-editorial text-3xl tracking-tight text-[#FAFAFA]">
        {title}
      </h1>
      <p className="mt-2 text-sm text-[#A1A1AA]">{description}</p>

      <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => void switchDemoRole("CLIENT")}
          className="btn-tactile flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-[#E5D3B3] px-3 py-2.5 text-xs font-semibold text-[#09090B] hover:bg-[#FAFAFA]"
        >
          <UserCheck className="h-4 w-4" aria-hidden="true" />
          Client Demo
        </button>
        <button
          type="button"
          onClick={() => void switchDemoRole("FREELANCER")}
          className="btn-tactile flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[#242429] bg-[#18181C] px-3 py-2.5 text-xs font-semibold text-[#FAFAFA] hover:border-[#E5D3B3]/40"
        >
          <UserCheck className="h-4 w-4 text-[#E5D3B3]" aria-hidden="true" />
          Top Freelancer
        </button>
        <button
          type="button"
          onClick={() => void switchDemoRole("NEW_HOBBYIST")}
          className="btn-tactile flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[#E5D3B3]/35 bg-[#18181C] px-3 py-2.5 text-xs font-semibold text-[#E5D3B3] hover:border-[#E5D3B3]/60"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          New Hobbyist
        </button>
      </div>

      <button
        type="button"
        onClick={() => setAuthModalOpen(true)}
        className="mt-5 text-xs font-medium text-[#A1A1AA] underline underline-offset-4 hover:text-[#FAFAFA]"
      >
        Or sign in / create an account with email
      </button>
    </div>
  );
}
