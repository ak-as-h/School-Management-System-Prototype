"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Info, Lock, ShieldCheck } from "lucide-react";
import { ROLE_DEFINITIONS } from "@/config/roles";
import { DEMO_LOGIN_ACCOUNTS } from "@/data/seed-users";
import { useAuth } from "@/context/auth-context";
import type { UserRole } from "@/types/auth";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function RoleLoginView({ role }: { role: UserRole }) {
  const roleDef = ROLE_DEFINITIONS[role];
  const demo = DEMO_LOGIN_ACCOUNTS[role];
  const { hydrated, currentUser, login, authMode } = useAuth();
  const router = useRouter();
  const usingSupabase = authMode === "supabase";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!hydrated || !currentUser) return;
    if (currentUser.role === role) {
      router.replace(roleDef.dashboardPath);
    }
  }, [hydrated, currentUser, role, roleDef.dashboardPath, router]);

  const showDemoCard =
    !usingSupabase ||
    (process.env.NEXT_PUBLIC_SHOW_DEMO_LOGINS !== "false" &&
      Boolean(process.env.NEXT_PUBLIC_DEMO_LOGIN_PASSWORD));

  const handleAutofill = () => {
    setEmail(demo.email);
    setPassword(
      usingSupabase
        ? process.env.NEXT_PUBLIC_DEMO_LOGIN_PASSWORD ?? ""
        : "phase1-preview"
    );
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const result = await login(email, password, role);
    if (!result.success) {
      setError(result.error ?? "Unable to sign in.");
      setSubmitting(false);
      return;
    }

    router.replace(roleDef.dashboardPath);
  };

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-12">
      {/* Left Institutional Panel */}
      <div className="flex flex-col justify-between bg-[#0f2942] px-6 py-8 text-white sm:px-10 lg:col-span-5 lg:px-12 lg:py-12">
        <div>
          <Link href="/login" className="inline-block">
            <BrandLogo dark />
          </Link>

          <div className="mt-10 lg:mt-16">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
              {roleDef.accessTier}
            </span>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
              {roleDef.portalTitle}
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
              {roleDef.portalSubtitle}
            </p>

            <ul className="mt-8 space-y-2.5 text-sm text-slate-200">
              {roleDef.responsibilities.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-white/15 bg-white/5 p-4 text-xs text-slate-300">
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
            <p className="leading-relaxed">{roleDef.securityNote}</p>
          </div>
        </div>
      </div>

      {/* Right Sign-in Form */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:col-span-7 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Role Portals
          </Link>

          <div className="mt-6">
            <Badge variant={usingSupabase ? "success" : "neutral"}>
              {usingSupabase ? "School Portal · Supabase Auth" : "School Portal · Preview Mode"}
            </Badge>
            <h2 className="mt-3 text-xl font-semibold text-slate-900">
              Sign in as {roleDef.label}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your assigned school credentials to access your role workspace.
            </p>
          </div>

          {currentUser && currentUser.role !== role ? (
            <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              Currently signed in as <strong>{currentUser.fullName}</strong> ({ROLE_DEFINITIONS[currentUser.role].shortLabel}). Signing in here switches to a separate {roleDef.shortLabel} {usingSupabase ? "session" : "preview session"}.
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-slate-700"
              >
                School Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={demo.email}
                className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                {usingSupabase ? null : (
                  <span className="text-[11px] text-slate-400">
                    Any demo value accepted in preview
                  </span>
                )}
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0f2942]/15"
              />
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {error}
              </div>
            ) : null}

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? "Opening workspace..." : `Sign in to ${roleDef.shortLabel} Portal`}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {/* Demo Account Helper (controlled by NEXT_PUBLIC_SHOW_DEMO_LOGINS in Supabase mode) */}
          {showDemoCard ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2 text-xs text-slate-600">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0f2942]" />
                  <div>
                    <p className="font-semibold text-slate-900">
                      {usingSupabase ? "Demo Supabase Account" : "Preview Demo Account"}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-600">{demo.email}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {usingSupabase ? (
                        <>
                          Password:{" "}
                          <span className="font-mono text-slate-700">
                            {process.env.NEXT_PUBLIC_DEMO_LOGIN_PASSWORD}
                          </span>
                        </>
                      ) : (
                        "Frontend preview only — add your Supabase publishable key in .env.local to activate live Supabase Auth."
                      )}
                    </p>
                  </div>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={handleAutofill}>
                  Fill
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
